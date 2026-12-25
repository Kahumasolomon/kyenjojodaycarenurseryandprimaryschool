"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { sendNotificationToGuardians } from "@/lib/notifications";

export type FinanceState = { error: string | null; success: boolean; receiptId?: string };

export async function createInvoiceAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  const user = await getCurrentUser();
  if (!user || (user.role !== "BURSAR" && user.role !== "ADMIN")) {
    return { error: "Unauthorized access.", success: false };
  }

  const learnerId = String(formData.get("learnerId") || "");
  const term = String(formData.get("term") || "").trim();
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const yearId = String(formData.get("yearId") || "");

  if (!learnerId || !term || !yearId || isNaN(amount) || amount <= 0) {
    return { error: "Please fill all fields with a valid amount.", success: false };
  }

  try {
    const academicTerm = await prisma.academicTerm.findFirst({ where: { academicYearId: yearId, name: term }, select: { id: true, name: true } });
    if (!academicTerm) return { error: "Select a valid term from the chosen academic year.", success: false };

    const existingInvoice = await prisma.feeInvoice.findFirst({
      where: {
        learnerId,
        term: { equals: term, mode: "insensitive" },
        academicYearId: yearId || null
      }
    });

    if (existingInvoice) {
      return { 
        error: `An invoice for "${term}" already exists for this learner. Please record a payment against the existing invoice.`, 
        success: false 
      };
    }

    const learner = await prisma.learnerProfile.findUnique({
      where: { id: learnerId },
      select: { id: true, firstName: true, lastName: true },
    });
    if (!learner) return { error: "Learner not found.", success: false };
    await prisma.feeInvoice.create({
      data: { learnerId, term: academicTerm.name, amount, academicYearId: yearId },
    });
    await sendNotificationToGuardians(
      learner.id,
      "New school invoice",
      `A ${term} invoice of UGX ${amount.toLocaleString()} has been issued for ${learner.firstName} ${learner.lastName}.`
    );
    
    revalidatePath("/bursar");
    return { error: null, success: true };
  } catch (error) {
    return { error: "Failed to create invoice.", success: false };
  }
}

export async function recordPaymentAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  const user = await getCurrentUser();
  if (!user || (user.role !== "BURSAR" && user.role !== "ADMIN")) {
    return { error: "Unauthorized access.", success: false };
  }

  const invoiceId = String(formData.get("invoiceId") || "");
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const method = String(formData.get("method") || "CASH");
  const reference = String(formData.get("reference") || "").trim();

  if (!invoiceId || isNaN(amount) || amount <= 0) {
    return { error: "Please enter a valid amount.", success: false };
  }

  try {
    // FETCH INVOICE TO PREVENT OVERPAYMENT
    const invoice = await prisma.feeInvoice.findUnique({
      where: { id: invoiceId },
      include: { payments: true }
    });

    if (!invoice) return { error: "Invoice not found.", success: false };

    const totalPaid = invoice.payments.reduce((sum, p) => sum + p.amount, 0);
    const balance = invoice.amount - totalPaid;

    if (amount > balance) {
      return { 
        error: `Payment exceeds the remaining balance. Remaining balance is ${balance.toLocaleString()} UGX.`, 
        success: false 
      };
    }

    const payment = await prisma.feePayment.create({
      data: { invoiceId, amount, method, reference: reference || null },
    });
    const remainingBalance = balance - amount;
    const learner = await prisma.learnerProfile.findUnique({
      where: { id: invoice.learnerId },
      select: { id: true, firstName: true, lastName: true },
    });
    if (learner) {
      const fullyPaid = remainingBalance <= 0;
      await sendNotificationToGuardians(
        learner.id,
        fullyPaid ? "School fees fully paid" : "Payment received",
        fullyPaid
          ? `UGX ${amount.toLocaleString()} has been received for ${learner.firstName} ${learner.lastName}'s ${invoice.term} invoice. The invoice is now fully paid.`
          : `UGX ${amount.toLocaleString()} has been received for ${learner.firstName} ${learner.lastName}'s ${invoice.term} invoice. Remaining balance: UGX ${remainingBalance.toLocaleString()}.`
      );
    }

    revalidatePath("/bursar");
    return { error: null, success: true, receiptId: payment.id };
  } catch (error) {
    return { error: "Failed to record payment.", success: false };
  }
}