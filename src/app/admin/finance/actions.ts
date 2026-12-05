"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type FinanceState = { error: string | null; success: boolean };

export async function createInvoiceAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  await requireAdmin();

  const learnerId = String(formData.get("learnerId") || "");
  const term = String(formData.get("term") || "").trim();
  const amount = parseInt(String(formData.get("amount") || "0"), 10);

  if (!learnerId || !term || isNaN(amount) || amount <= 0) {
    return { error: "Learner, term, and a valid amount are required.", success: false };
  }

  try {
    await prisma.feeInvoice.create({
      data: { learnerId, term, amount },
    });
  } catch (error) {
    return { error: "Could not create invoice.", success: false };
  }

  revalidatePath("/admin/finance");
  return { error: null, success: true };
}

export async function recordPaymentAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  await requireAdmin();

  const invoiceId = String(formData.get("invoiceId") || "");
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const method = String(formData.get("method") || "");
  const reference = String(formData.get("reference") || "").trim();

  if (!invoiceId || isNaN(amount) || amount <= 0 || !method) {
    return { error: "Invoice, valid amount, and method are required.", success: false };
  }

  try {
    await prisma.feePayment.create({
      data: { invoiceId, amount, method, reference: reference || null },
    });
  } catch (error) {
    return { error: "Could not record payment.", success: false };
  }

  revalidatePath("/admin/finance");
  return { error: null, success: true };
}