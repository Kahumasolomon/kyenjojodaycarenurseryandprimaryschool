"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

/**
 * Saves the subjects allocated to a specific class.
 */
export async function saveClassSubjectsAction(classLevel: string, subjectIds: string[]) {
  await requireAdmin();
  
  try {
    await prisma.classSubject.deleteMany({ where: { classLevel } });
    
    if (subjectIds.length > 0) {
      await prisma.classSubject.createMany({
        data: subjectIds.map(id => ({ classLevel, subjectId: id }))
      });
    }
    
    revalidatePath("/admin/subjects");
    revalidatePath("/admin/exams");
    revalidatePath("/teacher/marks");
    
    return { success: true };
  } catch (error) {
    console.error("Failed to save class subject allocation:", error);
    return { success: false, error: "Database error while saving." };
  }
}

/**
 * Seeds the Master Subject List with the standard Ugandan Curriculum.
 */
export async function loadDefaultSubjectsAction() {
  await requireAdmin();

  const defaultSubjects = [
    // Nursery
    { name: "Language Development I", code: "LD1" },
    { name: "Language Development II", code: "LD2" },
    { name: "Mathematical Concepts", code: "MATH-C" },
    { name: "Creative Arts", code: "ART" },
    { name: "Health & Hygiene", code: "HEAL" },
    { name: "Religious Education (CRE/IRE)", code: "RE" },
    
    // Primary
    { name: "English", code: "ENG" },
    { name: "Mathematics", code: "MATH" },
    { name: "Science", code: "SCI" },
    { name: "Social Studies (SST)", code: "SST" },
    { name: "Agriculture", code: "AGR" },
    { name: "Local Language", code: "LL" },
    { name: "Music", code: "MUS" },
    { name: "Physical Education", code: "PE" }
  ];

  try {
    // Upsert each subject so we don't duplicate if they already exist
    for (const sub of defaultSubjects) {
      await prisma.subject.upsert({
        where: { name: sub.name },
        update: {},
        create: sub
      });
    }
    revalidatePath("/admin/subjects");
    revalidatePath("/admin/exams");
    return { success: true };
  } catch (error) {
    console.error("Failed to load defaults", error);
    return { success: false, error: "Database error." };
  }
}