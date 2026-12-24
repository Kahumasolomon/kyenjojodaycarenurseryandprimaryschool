"use server";

import { prisma } from "@/lib/db";
import { requireAdmin, requireFinanceAccess } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { generateTermInvoices, previewTermInvoices } from "@/lib/finance/invoice-generation";
import { sendNotificationToGuardians, sendNotificationToAdmins } from "@/lib/notifications";

export type FinanceState = { error: string | null; success: boolean; message?: string; preview?: { eligibleCount: number; invoiceCount: number; alreadyInvoiced: number; missingFeeCount: number; totalAmount: number } };

const financePath = "/admin/finance";

function value(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function validAmount(raw: string) {
  const amount = Number(raw);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export async function createAdminInvoiceAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  await requireFinanceAccess();
  const learnerId = value(formData, "learnerId");
  const term = value(formData, "term");
  const academicYearId = value(formData, "yearId");
  const amount = validAmount(value(formData, "amount"));
  if (!learnerId || !term || !academicYearId || !amount) {
    return { error: "Choose a learner, academic year and term, and enter a valid amount.", success: false };
  }

  try {
    const [learner, year, academicTerm] = await Promise.all([
      prisma.learnerProfile.findUnique({ where: { id: learnerId }, select: { id: true, status: true, firstName: true, lastName: true } }),
      prisma.academicYear.findUnique({ where: { id: academicYearId }, select: { id: true } }),
      prisma.academicTerm.findFirst({ where: { academicYearId, name: term }, select: { id: true, name: true } }),
    ]);
    if (!learner || learner.status !== "ACTIVE" || !year || !academicTerm) {
      return { error: "The selected learner, academic year or term is not available.", success: false };
    }
    await prisma.feeInvoice.create({ data: { learnerId, term: academicTerm.name, amount, academicYearId } });
    await Promise.all([
      sendNotificationToGuardians(learner.id, "New school invoice", `A ${term} invoice of UGX ${amount.toLocaleString()} has been issued for ${learner.firstName} ${learner.lastName}.`),
      sendNotificationToAdmins("New school invoice", `A ${term} invoice has been created for ${learner.firstName} ${learner.lastName}.`, "/admin/finance"),
    ]);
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
  await requireFinanceAccess();
  const invoiceId = value(formData, "invoiceId");
  const amount = validAmount(value(formData, "amount"));
  const method = value(formData, "method");
  const reference = value(formData, "reference") || null;
  if (!invoiceId || !amount || !["CASH", "MOBILE_MONEY", "BANK", "OTHER"].includes(method)) {
    return { error: "Choose an invoice, a valid amount and a supported payment method.", success: false };
  }

  try {
    const paymentInfo = await prisma.$transaction(async (tx) => {
      const invoice = await tx.feeInvoice.findUnique({
        where: { id: invoiceId },
        include: { payments: { select: { amount: true } }, learner: { select: { firstName: true, lastName: true } } },
      });
      if (!invoice) throw new Error("INVOICE_NOT_FOUND");
      const paid = invoice.payments.reduce((sum, payment) => sum + payment.amount, 0);
      const balance = invoice.amount - paid;
      if (amount > balance || balance <= 0) throw new Error("PAYMENT_EXCEEDS_BALANCE");
      await tx.feePayment.create({ data: { invoiceId, amount, method, reference } });
      return {
        learnerId: invoice.learnerId,
        learnerName: `${invoice.learner.firstName} ${invoice.learner.lastName}`,
        term: invoice.term,
        remainingBalance: balance - amount,
      };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    const fullyPaid = paymentInfo.remainingBalance <= 0;
    await Promise.all([
      sendNotificationToGuardians(
        paymentInfo.learnerId,
        fullyPaid ? "School fees fully paid" : "Payment received",
        fullyPaid
          ? `UGX ${amount.toLocaleString()} has been received for ${paymentInfo.learnerName}'s ${paymentInfo.term} invoice. The invoice is now fully paid.`
          : `UGX ${amount.toLocaleString()} has been received for ${paymentInfo.learnerName}'s ${paymentInfo.term} invoice. Remaining balance: UGX ${paymentInfo.remainingBalance.toLocaleString()}.`
      ),
      sendNotificationToAdmins("School payment recorded", `UGX ${amount.toLocaleString()} received for ${paymentInfo.learnerName}'s ${paymentInfo.term} invoice.`, "/admin/finance"),
    ]);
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

export async function previewBulkInvoiceAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  await requireFinanceAccess();
  const academicTermId = value(formData, "academicTermId");
  const classLevel = value(formData, "classLevel");
  if (!academicTermId) return { error: "Select a configured academic term.", success: false };
  try {
    const academicTerm = await prisma.academicTerm.findUnique({ where: { id: academicTermId }, select: { id: true, name: true, academicYearId: true } });
    if (!academicTerm) return { error: "The selected academic term was not found.", success: false };
    const { academicYearId, name: term } = academicTerm;
    const preview = await previewTermInvoices({ academicYearId, term, classLevel: classLevel || undefined });
    return { error: null, success: true, preview };
  } catch (error) {
    console.error("Bulk invoice preview failed", error);
    return { error: "Could not prepare the invoice preview.", success: false };
  }
}

export async function bulkInvoiceAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  await requireFinanceAccess();
  const academicTermId = value(formData, "academicTermId");
  const classLevel = value(formData, "classLevel");
  if (!academicTermId) return { error: "Select a configured academic term.", success: false };
  try {
    const academicTerm = await prisma.academicTerm.findUnique({ where: { id: academicTermId }, select: { id: true, name: true, academicYearId: true } });
    if (!academicTerm) return { error: "The selected academic term was not found.", success: false };
    const { academicYearId, name: term } = academicTerm;
    const result = await generateTermInvoices({ academicYearId, term, source: "ADMIN", classLevel: classLevel || undefined });
    if (result.createdCount > 0) await sendNotificationToAdmins("Bulk invoices generated", `${result.createdCount} ${term} invoices were generated.`, "/admin/finance");
    revalidatePath(financePath);
    return {
      error: null, success: true,
      message: `Created ${result.createdCount} invoices. Skipped ${result.skippedCount} already invoiced; ${result.missingFeeCount} learners had no matching fee.`,
    };
  } catch (error) {
    console.error("Bulk invoice generation failed", error);
    return { error: "Invoice generation failed. Check the invoice list before retrying.", success: false };
  }
}
