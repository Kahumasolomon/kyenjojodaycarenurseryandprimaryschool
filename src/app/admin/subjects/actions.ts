"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

/**
 * Saves the subjects allocated to a specific class.
 * It first deletes all existing allocations for that class, then creates the new ones.
 */
export async function saveClassSubjectsAction(classLevel: string, subjectIds: string[]) {
  await requireAdmin();
  
  try {
    // 1. Delete existing allocations for this class
    await prisma.classSubject.deleteMany({ 
      where: { classLevel } 
    });
    
    // 2. Insert the new allocations
    if (subjectIds.length > 0) {
      await prisma.classSubject.createMany({
        data: subjectIds.map(id => ({ classLevel, subjectId: id }))
      });
    }
    
    // 3. Revalidate paths so the UI updates instantly
    revalidatePath("/admin/subjects");
    revalidatePath("/teacher/marks");
    
    return { success: true };
  } catch (error) {
    console.error("Failed to save class subject allocation:", error);
    return { success: false, error: "Database error while saving." };
  }
}