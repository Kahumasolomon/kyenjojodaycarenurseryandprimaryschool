"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function saveFeeStructureAction(formData: FormData) {
  await requireAdmin();
  
  const classLevel = String(formData.get("classLevel") || "");
  const term = String(formData.get("term") || "").trim();
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const yearId = String(formData.get("yearId") || "");

  // 1. Validate inputs
  if (!classLevel || !term || isNaN(amount) || amount <= 0) {
    redirect("/admin/finance/settings?error=" + encodeURIComponent("Please fill all fields with a valid amount."));
  }

  try {
    // 2. Check for existing fee structure (Duplicate Prevention)
    const existing = await prisma.feeStructure.findFirst({
      where: {
        classLevel,
        term: { equals: term, mode: "insensitive" },
        academicYearId: yearId || null
      }
    });

    if (existing) {
      redirect("/admin/finance/settings?error=" + encodeURIComponent(`A fee structure for ${classLevel} - ${term} already exists. Please edit the existing one.`));
    }

    // 3. Create the new fee structure
    await prisma.feeStructure.create({
      data: { 
        classLevel, 
        term, 
        amount, 
        academicYearId: yearId || null 
      }
    });

  } catch (error: any) {
    // If redirect throws, we need to let it pass through (Next.js handles it)
    if (error.message === "NEXT_REDIRECT") throw error;
    
    // Catch any database error
    redirect("/admin/finance/settings?error=" + encodeURIComponent("Failed to save fee structure."));
  }

  // 4. Revalidate and redirect on success
  revalidatePath("/admin/finance/settings");
  revalidatePath("/admin/finance");
  redirect("/admin/finance/settings");
}