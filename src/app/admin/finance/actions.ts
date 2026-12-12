"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type FinanceState = { error: string | null; success: boolean; message?: string };

// ... (keep your existing createAdminInvoiceAction, recordAdminPaymentAction, deletePaymentAction, deleteInvoiceAction)

export async function bulkInvoiceAction(_prev: FinanceState, formData: FormData): Promise<FinanceState> {
  await requireAdmin();
  
  const term = String(formData.get("term") || "").trim();
  const yearId = String(formData.get("yearId") || "");
  const classLevel = String(formData.get("classLevel") || "");

  if (!term) return { error: "Term is required.", success: false };

  try {
    // 1. Fetch active learners
    const learners = await prisma.learnerProfile.findMany({
      where: {
        status: "ACTIVE",
        ...(classLevel ? { classLevel } : {})
      }
    });

    // 2. Fetch fee structures for this term/year
    const fees = await prisma.feeStructure.findMany({
      where: { term: { equals: term, mode: "insensitive" }, academicYearId: yearId || null }
    });

    let createdCount = 0;
    let skippedCount = 0;

    // 3. Generate invoices
    for (const learner of learners) {
      const boarding = learner.boardingStatus || "DAY";
      
      // Find matching fee (exact boarding match OR "ALL" status)
      const fee = fees.find(f => 
        f.classLevel === learner.classLevel && 
        (f.boardingStatus === boarding || f.boardingStatus === "ALL")
      );

      if (!fee) {
        skippedCount++;
        continue;
      }

      // Prevent duplicates
      const existing = await prisma.feeInvoice.findFirst({
        where: { learnerId: learner.id, term: { equals: term, mode: "insensitive" }, academicYearId: yearId || null }
      });

      if (existing) {
        skippedCount++;
        continue;
      }

      await prisma.feeInvoice.create({
        data: {
          learnerId: learner.id,
          term,
          amount: fee.amount,
          academicYearId: yearId || null
        }
      });
      createdCount++;
    }

    revalidatePath("/admin/finance");
    return { 
      error: null, 
      success: true, 
      message: `Successfully created ${createdCount} invoices. Skipped ${skippedCount} (already invoiced or no fee set).` 
    };
  } catch (error) {
    return { error: "Failed to generate bulk invoices.", success: false };
  }
}