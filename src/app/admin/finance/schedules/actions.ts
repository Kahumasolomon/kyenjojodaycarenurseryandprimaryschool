"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function saveTermScheduleAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const academicYearId = String(formData.get("academicYearId") ?? "").trim();
  const term = String(formData.get("term") ?? "").trim();
  const invoiceDateRaw = String(formData.get("invoiceDate") ?? "").trim();
  if (!academicYearId || !term || !/^\d{4}-\d{2}-\d{2}$/.test(invoiceDateRaw)) {
    throw new Error("Select an academic year, term and valid invoice date.");
  }
  const invoiceDate = new Date(`${invoiceDateRaw}T00:00:00.000Z`);
  if (Number.isNaN(invoiceDate.getTime())) throw new Error("Invalid invoice date.");
  await prisma.termInvoiceSchedule.upsert({
    where: { academicYearId_term: { academicYearId, term } },
    create: { academicYearId, term, invoiceDate, enabled: true },
    update: { invoiceDate, enabled: true, generatedAt: null },
  });
  revalidatePath("/admin/finance/schedules");
}
