"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { verifyPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export type GradingState = { error: string | null; success: boolean };

async function confirmAdmin(formData: FormData) {
  const admin = await requireAdmin();
  const password = String(formData.get("adminPassword") || "");
  if (!password) return { admin: null, error: "Enter your administrator password to confirm this grading change." };
  const account = await prisma.user.findUnique({
    where: { id: admin.id },
    select: { passwordHash: true, role: true, status: true },
  });
  if (!account || account.role !== "ADMIN" || account.status !== "ACTIVE" ||
      !(await verifyPassword(password, account.passwordHash))) {
    return { admin: null, error: "The administrator password is incorrect." };
  }
  return { admin, error: null };
}

function parseBand(formData: FormData) {
  return {
    minScore: Number(formData.get("minScore")),
    maxScore: Number(formData.get("maxScore")),
    grade: String(formData.get("grade") || "").trim().toUpperCase(),
    comment: String(formData.get("comment") || "").trim(),
    classGroup: String(formData.get("classGroup") || ""),
  };
}

function validateBand(band: ReturnType<typeof parseBand>): string | null {
  if (!Number.isInteger(band.minScore) || !Number.isInteger(band.maxScore) ||
      !band.grade || !["EARLY_YEARS", "PRIMARY"].includes(band.classGroup)) {
    return "Choose a class group and enter whole-number minimum, maximum and grade values.";
  }
  if (band.minScore < 0 || band.maxScore > 100 || band.minScore > band.maxScore) {
    return "Score ranges must be within 0–100 and the minimum cannot exceed the maximum.";
  }
  return null;
}

async function checkOverlap(band: ReturnType<typeof parseBand>, excludeId?: string) {
  return prisma.gradingScale.findFirst({
    where: {
      classGroup: band.classGroup,
      minScore: { lte: band.maxScore },
      maxScore: { gte: band.minScore },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { grade: true, minScore: true, maxScore: true },
  });
}

function refreshGradingAndReports() {
  revalidatePath("/admin/grading");
  revalidatePath("/reports/[learnerId]", "page");
  revalidatePath("/teacher/report-cards");
  revalidatePath("/parent");
}

export async function createGradeAction(_prev: GradingState, formData: FormData): Promise<GradingState> {
  const confirmed = await confirmAdmin(formData);
  if (!confirmed.admin) return { error: confirmed.error, success: false };

  const band = parseBand(formData);
  const invalid = validateBand(band);
  if (invalid) return { error: invalid, success: false };

  const overlap = await checkOverlap(band);
  if (overlap) return {
    error: `${band.classGroup === "PRIMARY" ? "P1–P7" : "Day Care–Top Class"} range overlaps ${overlap.grade} (${overlap.minScore}–${overlap.maxScore}).`,
    success: false,
  };

  try {
    const created = await prisma.gradingScale.create({
      data: { classGroup: band.classGroup, minScore: band.minScore, maxScore: band.maxScore, grade: band.grade, comment: band.comment || null },
    });
    await prisma.auditLog.create({
      data: { userId: confirmed.admin.id, action: "GRADING_BAND_CREATE", details: JSON.stringify({ gradingScaleId: created.id, ...band }) },
    });
  } catch {
    return { error: "Could not save this grading band. Refresh and try again.", success: false };
  }

  refreshGradingAndReports();
  return { error: null, success: true };
}

export async function updateGradeAction(_prev: GradingState, formData: FormData): Promise<GradingState> {
  const confirmed = await confirmAdmin(formData);
  if (!confirmed.admin) return { error: confirmed.error, success: false };

  const id = String(formData.get("id") || "");
  if (!id) return { error: "Grading band not found. Refresh and try again.", success: false };
  const band = parseBand(formData);
  const invalid = validateBand(band);
  if (invalid) return { error: invalid, success: false };

  const existing = await prisma.gradingScale.findUnique({ where: { id } });
  if (!existing) return { error: "This grading band no longer exists. Refresh the page.", success: false };
  const overlap = await checkOverlap(band, id);
  if (overlap) return {
    error: `${band.classGroup === "PRIMARY" ? "P1–P7" : "Day Care–Top Class"} range overlaps ${overlap.grade} (${overlap.minScore}–${overlap.maxScore}).`,
    success: false,
  };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.gradingScale.update({
        where: { id },
        data: { classGroup: band.classGroup, minScore: band.minScore, maxScore: band.maxScore, grade: band.grade, comment: band.comment || null },
      });
      await tx.auditLog.create({
        data: {
          userId: confirmed.admin!.id,
          action: "GRADING_BAND_UPDATE",
          details: JSON.stringify({
            gradingScaleId: id,
            before: { classGroup: existing.classGroup, minScore: existing.minScore, maxScore: existing.maxScore, grade: existing.grade, comment: existing.comment },
            after: band,
          }),
        },
      });
    });
  } catch {
    return { error: "Could not update this grading band. Refresh and try again.", success: false };
  }

  refreshGradingAndReports();
  return { error: null, success: true };
}

export async function deleteGradeAction(_prev: GradingState, formData: FormData): Promise<GradingState> {
  const confirmed = await confirmAdmin(formData);
  if (!confirmed.admin) return { error: confirmed.error, success: false };

  const id = String(formData.get("id") || "");
  if (!id) return { error: "Grading band not found. Refresh and try again.", success: false };
  const existing = await prisma.gradingScale.findUnique({ where: { id } });
  if (!existing) return { error: "This grading band no longer exists. Refresh the page.", success: false };

  const primaryClasses = ["P1", "P2", "P3", "P4", "P5", "P6", "P7"];
  const affectedMarks = await prisma.mark.count({
    where: {
      score: { gte: existing.minScore, lte: existing.maxScore },
      exam: {
        classLevel: existing.classGroup === "PRIMARY"
          ? { in: primaryClasses }
          : { notIn: primaryClasses, not: null },
      },
    },
  });
  if (affectedMarks > 0) {
    return {
      error: `This band is used by ${affectedMarks} stored mark(s). It cannot be deleted because regenerated historical reports could lose their grade. You may edit it instead; edits are recorded in the audit log.`,
      success: false,
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.gradingScale.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          userId: confirmed.admin!.id,
          action: "GRADING_BAND_DELETE",
          details: JSON.stringify({
            gradingScaleId: id,
            classGroup: existing.classGroup,
            minScore: existing.minScore,
            maxScore: existing.maxScore,
            grade: existing.grade,
            comment: existing.comment,
          }),
        },
      });
    });
  } catch {
    return { error: "Could not delete this grading band. Refresh and try again.", success: false };
  }

  refreshGradingAndReports();
  return { error: null, success: true };
}
