"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function saveFeeStructureAction(formData: FormData) {
  await requireAdmin();
  
  const classLevel = String(formData.get("classLevel") || "");
  const term = String(formData.get("term") || "");
  const amount = parseInt(String(formData.get("amount") || "0"), 10);
  const yearId = String(formData.get("yearId") || "");

  if (!classLevel || !term || isNaN(amount)) return;

  try {
    // Check if this fee structure already exists
    const existing = await prisma.feeStructure.findFirst({
      where: {
        classLevel,
        term,
        academicYearId: yearId || null
      }
    });

    if (existing) {
      // Update if it exists
      await prisma.feeStructure.update({
        where: { id: existing.id },
        data: { amount }
      });
    } else {
      // Create if it doesn't
      await prisma.feeStructure.create({
        data: {
          classLevel,
          term,
          amount,
          academicYearId: yearId || null
        }
      });
    }
  } catch (error) {
    console.error("Failed to save fee structure", error);
  }

  revalidatePath("/admin/finance/settings");
}