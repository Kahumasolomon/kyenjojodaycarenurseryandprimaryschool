"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function saveClassSubjectsAction(classLevel: string, subjectIds: string[]): Promise<{ success: boolean }> {
  await requireAdmin();

  if (!classLevel) return { success: false };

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
    return { success: false };
  }

  revalidatePath("/admin/subjects");
  return { success: true };
}

export async function loadDefaultSubjectsAction(): Promise<{ success: boolean }> {
  await requireAdmin();

  const defaultSubjects = [
    { name: "English", code: "ENG" },
    { name: "Mathematics", code: "MATH" },
    { name: "Science", code: "SCI" },
    { name: "Social Studies", code: "SST" },
    { name: "Religious Education", code: "RE" },
  ];

  try {
    for (const sub of defaultSubjects) {
      await prisma.subject.upsert({
        where: { name: sub.name },
        update: {},
        create: sub,
      });
    }
  } catch (error) {
    console.error("Failed to load default subjects", error);
    return { success: false };
  }

  revalidatePath("/admin/subjects");
  revalidatePath("/admin/exams");
  return { success: true };
}