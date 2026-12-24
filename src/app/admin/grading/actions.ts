"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type GradingState = { error: string | null; success: boolean };

export async function createGradeAction(_prev: GradingState, formData: FormData): Promise<GradingState> {
  await requireAdmin();

  const minScore = Number(formData.get("minScore"));
  const maxScore = Number(formData.get("maxScore"));
  const grade = String(formData.get("grade") || "").trim().toUpperCase();
  const comment = String(formData.get("comment") || "").trim();
  const classGroup = String(formData.get("classGroup") || "EARLY_YEARS");

  if (!Number.isInteger(minScore) || !Number.isInteger(maxScore) || !grade || !["EARLY_YEARS", "PRIMARY"].includes(classGroup)) {
    return { error: "Choose a class group and enter whole-number minimum, maximum and grade values.", success: false };
  }
  if (minScore < 0 || maxScore > 100 || minScore > maxScore) {
    return { error: "Score ranges must be within 0–100 and the minimum cannot exceed the maximum.", success: false };
  }
  const overlap = await prisma.gradingScale.findFirst({
    where: { classGroup, minScore: { lte: maxScore }, maxScore: { gte: minScore } },
    select: { grade: true, minScore: true, maxScore: true },
  });
  if (overlap) return { error: `${classGroup === "PRIMARY" ? "P1–P7" : "Day Care–Top Class"} range overlaps ${overlap.grade} (${overlap.minScore}–${overlap.maxScore}).`, success: false };

  try {
    await prisma.gradingScale.create({
      data: { classGroup, minScore, maxScore, grade, comment: comment || null },
    });
  } catch (error) {
    return { error: "Could not save grade.", success: false };
  }

  revalidatePath("/admin/grading");
  return { error: null, success: true };
}

export async function deleteGradeAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) await prisma.gradingScale.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/grading");
}