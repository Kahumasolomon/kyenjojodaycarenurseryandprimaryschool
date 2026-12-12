"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";

export type FinanceState = { error: string | null; success: boolean; message?: string };

const financePath = "/admin/finance";

function value(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function validAmount(raw: string) {
  const amount = Number(raw);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export async function createAdminInvoiceAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  await requireAdmin();
  const learnerId = value(formData, "learnerId");
  const term = value(formData, "term");
  const academicYearId = value(formData, "yearId");
  const amount = validAmount(value(formData, "amount"));
  if (!learnerId || !term || !academicYearId || !amount) {
    return { error: "Choose a learner, academic year and term, and enter a valid amount.", success: false };
  }

  try {
    const [learner, year] = await Promise.all([
      prisma.learnerProfile.findUnique({ where: { id: learnerId }, select: { id: true, status: true } }),
      prisma.academicYear.findUnique({ where: { id: academicYearId }, select: { id: true } }),
    ]);
    if (!learner || learner.status !== "ACTIVE" || !year) {
      return { error: "The selected learner or academic year is not available.", success: false };
    }
    await prisma.feeInvoice.create({ data: { learnerId, term, amount, academicYearId } });
    revalidatePath(financePath);
    return { error: null, success: true, message: "Invoice created." };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "An invoice already exists for this learner, year and term.", success: false };
    }
    return { error: "Could not create the invoice.", success: false };
  }
}

export async function recordAdminPaymentAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  await requireAdmin();
  const invoiceId = value(formData, "invoiceId");
  const amount = validAmount(value(formData, "amount"));
  const method = value(formData, "method");
  const reference = value(formData, "reference") || null;
  if (!invoiceId || !amount || !["CASH", "MOBILE_MONEY", "BANK", "OTHER"].includes(method)) {
    return { error: "Choose an invoice, a valid amount and a supported payment method.", success: false };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const invoice = await tx.feeInvoice.findUnique({
        where: { id: invoiceId },
        include: { payments: { select: { amount: true } } },
      });
      if (!invoice) throw new Error("INVOICE_NOT_FOUND");
      const paid = invoice.payments.reduce((sum, payment) => sum + payment.amount, 0);
      const balance = invoice.amount - paid;
      if (amount > balance || balance <= 0) throw new Error("PAYMENT_EXCEEDS_BALANCE");
      await tx.feePayment.create({ data: { invoiceId, amount, method, reference } });
    });
    revalidatePath(financePath);
    return { error: null, success: true, message: "Payment recorded." };
  } catch (error) {
    if (error instanceof Error && error.message === "INVOICE_NOT_FOUND") {
      return { error: "The selected invoice could not be found.", success: false };
    }
    if (error instanceof Error && error.message === "PAYMENT_EXCEEDS_BALANCE") {
      return { error: "The payment exceeds the outstanding invoice balance.", success: false };
    }
    return { error: "Could not record the payment.", success: false };
  }
}

export async function deletePaymentAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  if (!id) throw new Error("Payment ID is required.");
  await prisma.feePayment.delete({ where: { id } });
  revalidatePath(financePath);
}

export async function deleteInvoiceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = value(formData, "id");
  if (!id) throw new Error("Invoice ID is required.");
  await prisma.feeInvoice.delete({ where: { id } });
  revalidatePath(financePath);
}

export async function bulkInvoiceAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  await requireAdmin();
  const term = value(formData, "term");
  const academicYearId = value(formData, "yearId");
  const classLevel = value(formData, "classLevel");
  if (!term || !academicYearId) {
    return { error: "Select an academic year and enter the term.", success: false };
  }

  try {
    const year = await prisma.academicYear.findUnique({ where: { id: academicYearId } });
    if (!year) return { error: "The selected academic year was not found.", success: false };

    const enrollments = await prisma.enrollment.findMany({
      where: {
        academicYearId,
        status: "ACTIVE",
        learner: { status: "ACTIVE", ...(classLevel ? {} : {}) },
        ...(classLevel ? { classLevel } : {}),
      },
      include: { learner: { select: { id: true, boardingStatus: true } } },
    });
    const learnerIds = enrollments.map((e) => e.learnerId);
    const [fees, existing] = await Promise.all([
      prisma.feeStructure.findMany({
        where: { term: { equals: term, mode: "insensitive" }, OR: [{ academicYearId }, { academicYearId: null }] },
      }),
      prisma.feeInvoice.findMany({
        where: { academicYearId, term: { equals: term, mode: "insensitive" }, learnerId: { in: learnerIds } },
        select: { learnerId: true },
      }),
    ]);

    const existingIds = new Set(existing.map((invoice) => invoice.learnerId));
    const feeFor = (className: string, boarding: string) =>
      fees.find((fee) => fee.classLevel === className && fee.boardingStatus === boarding) ??
      fees.find((fee) => fee.classLevel === className && fee.boardingStatus === "ALL");

    const data: { learnerId: string; academicYearId: string; term: string; amount: number }[] = [];
    let skipped = 0;
    let missingFee = 0;
    for (const enrollment of enrollments) {
      if (existingIds.has(enrollment.learnerId)) { skipped++; continue; }
      const fee = feeFor(enrollment.classLevel, enrollment.learner.boardingStatus || "DAY");
      if (!fee) { missingFee++; continue; }
      data.push({ learnerId: enrollment.learnerId, academicYearId, term, amount: fee.amount });
    }

    const result = data.length
      ? await prisma.feeInvoice.createMany({ data, skipDuplicates: true })
      : { count: 0 };
    const duplicateRaceSkips = data.length - result.count;
    await prisma.invoiceGenerationRun.create({
      data: {
        academicYearId, term, source: "ADMIN", status: "COMPLETED",
        createdCount: result.count, skippedCount: skipped + duplicateRaceSkips,
        missingFeeCount: missingFee,
      },
    });
    revalidatePath(financePath);
    return {
      error: null, success: true,
      message: `Created ${result.count} invoices. Skipped ${skipped + duplicateRaceSkips} already invoiced; ${missingFee} learners had no matching fee.`,
    };
  } catch (error) {
    console.error("Bulk invoice generation failed", error);
    return { error: "Invoice generation failed. No partial result should be assumed; check the invoice list before retrying.", success: false };
  }
}
