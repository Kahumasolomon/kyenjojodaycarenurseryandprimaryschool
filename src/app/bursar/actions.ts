"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session"; // We reuse requireAdmin logic for Bursar too
import { revalidatePath } from "next/cache";

export type FinanceState = { error: string | null; success: boolean; receiptId?: string };

export async function createInvoiceAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  const user = await requireAdmin();
  if (user.role !== "BURSAR" && user.role !== "ADMIN") return { error: "Unauthorized", success: false };

  const learnerId = String(formData.get("learnerId") || "");
  const term = String(formData.get("term") || "");
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const yearId = String(formData.get("yearId") || "");

  if (!learnerId || !term || isNaN(amount) || amount <= 0) {
    return { error: "Please fill all fields with a valid amount.", success: false };
  }

  try {
    await prisma.feeInvoice.create({
      data: { learnerId, term, amount, academicYearId: yearId || null },
    });
    revalidatePath("/bursar");
    revalidatePath("/bursar/invoices");
    return { error: null, success: true };
  } catch (error) {
    return { error: "Failed to create invoice.", success: false };
  }
}

export async function recordPaymentAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  const user = await requireAdmin();
  if (user.role !== "BURSAR" && user.role !== "ADMIN") return { error: "Unauthorized", success: false };

  const invoiceId = String(formData.get("invoiceId") || "");
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const method = String(formData.get("method") || "CASH");
  const reference = String(formData.get("reference") || "").trim();

  if (!invoiceId || isNaN(amount) || amount <= 0) {
    return { error: "Please enter a valid amount.", success: false };
  }

  try {
    const payment = await prisma.feePayment.create({
      data: { invoiceId, amount, method, reference: reference || null },
    });
    
    revalidatePath("/bursar");
    revalidatePath("/bursar/payments");
    revalidatePath("/bursar/invoices");
    
    // Return the payment ID so the UI can show the receipt immediately
    return { error: null, success: true, receiptId: payment.id };
  } catch (error) {
    return { error: "Failed to record payment.", success: false };
  }
}