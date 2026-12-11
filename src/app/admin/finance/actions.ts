"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type FinanceState = { error: string | null; success: boolean };

export async function createAdminInvoiceAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  await requireAdmin();

  const learnerId = String(formData.get("learnerId") || "");
  const term = String(formData.get("term") || "").trim();
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const yearId = String(formData.get("yearId") || "");

  if (!learnerId || !term || isNaN(amount) || amount <= 0) {
    return { error: "Please fill all fields with a valid amount.", success: false };
  }

  try {
    // PREVENT DUPLICATE INVOICE
    const existing = await prisma.feeInvoice.findFirst({
      where: { learnerId, term: { equals: term, mode: "insensitive" }, academicYearId: yearId || null }
    });

    if (existing) {
      return { error: `An invoice for "${term}" already exists for this learner.`, success: false };
    }

    await prisma.feeInvoice.create({ data: { learnerId, term, amount, academicYearId: yearId || null } });
    revalidatePath("/admin/finance");
    return { error: null, success: true };
  } catch (error) {
    return { error: "Failed to create invoice.", success: false };
  }
}

export async function recordAdminPaymentAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  await requireAdmin();

  const invoiceId = String(formData.get("invoiceId") || "");
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const method = String(formData.get("method") || "CASH");
  const reference = String(formData.get("reference") || "").trim();

  if (!invoiceId || isNaN(amount) || amount <= 0) {
    return { error: "Please enter a valid amount.", success: false };
  }

  try {
    // PREVENT OVERPAYMENT
    const invoice = await prisma.feeInvoice.findUnique({
      where: { id: invoiceId },
      include: { payments: true }
    });

    if (!invoice) return { error: "Invoice not found.", success: false };

    const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
    const balance = invoice.amount - totalPaid;

    if (amount > balance) {
      return { error: `Payment exceeds remaining balance of ${balance.toLocaleString()} UGX.`, success: false };
    }

    await prisma.feePayment.create({ data: { invoiceId, amount, method, reference: reference || null } });
    revalidatePath("/admin/finance");
    return { error: null, success: true };
  } catch (error) {
    return { error: "Failed to record payment.", success: false };
  }
}

// DELETE ACTIONS
export async function deletePaymentAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) {
    await prisma.feePayment.delete({ where: { id } }).catch(() => {});
  }
  revalidatePath("/admin/finance");
}

export async function deleteInvoiceAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) {
    await prisma.feeInvoice.delete({ where: { id } }).catch(() => {});
  }
  revalidatePath("/admin/finance");
}