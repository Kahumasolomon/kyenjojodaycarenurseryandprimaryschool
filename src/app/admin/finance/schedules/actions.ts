"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function saveTermScheduleAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const academicTermId = String(formData.get("academicTermId") ?? "").trim();
  const invoiceDateRaw = String(formData.get("invoiceDate") ?? "").trim();
  if (!academicTermId || !/^\d{4}-\d{2}-\d{2}$/.test(invoiceDateRaw)) {
    throw new Error("Select a configured academic term and valid invoice date.");
  }
  const academicTerm = await prisma.academicTerm.findUnique({ where: { id: academicTermId }, select: { id: true, name: true, academicYearId: true } });
  if (!academicTerm) throw new Error("The selected academic term is no longer available.");
  const { academicYearId, name: term } = academicTerm;
  const invoiceDate = new Date(`${invoiceDateRaw}T00:00:00.000Z`);
  if (Number.isNaN(invoiceDate.getTime())) throw new Error("Invalid invoice date.");
  await prisma.termInvoiceSchedule.upsert({
    where: { academicYearId_term: { academicYearId, term } },
    create: { academicYearId, term, invoiceDate, enabled: true },
    update: { invoiceDate, enabled: true, generatedAt: null },
  });
  revalidatePath("/admin/finance/schedules");
}


export async function initializeCurrentYearEnrollmentsAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const academicYearId = String(formData.get("academicYearId") ?? "").trim();
  if (!academicYearId) throw new Error("Select the current academic year.");
  const year = await prisma.academicYear.findFirst({
    where: { id: academicYearId, isCurrent: true },
    select: { id: true },
  });
  if (!year) throw new Error("This action is only available for the year marked as current.");
  const learners = await prisma.learnerProfile.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, classLevel: true, stream: true, status: true },
  });
  if (learners.length) {
    await prisma.enrollment.createMany({
      data: learners.map((learner) => ({
        learnerId: learner.id,
        academicYearId,
        classLevel: learner.classLevel,
        stream: learner.stream,
        status: learner.status,
      })),
      skipDuplicates: true,
    });
  }
  revalidatePath("/admin/finance");
  revalidatePath("/admin/finance/schedules");
}
