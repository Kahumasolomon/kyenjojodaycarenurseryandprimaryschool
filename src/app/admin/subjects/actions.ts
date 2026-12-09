"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function saveClassSubjectsAction(formData: FormData) {
  await requireAdmin();
  
  const classLevel = String(formData.get("classLevel") || "");
  const subjectIds = formData.getAll("subjectIds") as string[];

  if (!classLevel) return;

  try {
    // 1. Remove all existing subjects for this class
    await prisma.classSubject.deleteMany({ where: { classLevel } });
    
    // 2. Add the selected subjects
    if (subjectIds.length > 0) {
      await prisma.classSubject.createMany({
        data: subjectIds.map(id => ({ classLevel, subjectId: id }))
      });
    }
  } catch (error) {
    console.error("Failed to save class subjects", error);
  }

  revalidatePath("/admin/subjects");
}