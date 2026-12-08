"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type ExamState = { error: string | null; success: boolean };

// Action to create a Master Subject
export async function createSubjectAction(_prev: ExamState, formData: FormData): Promise<ExamState> {
  await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  const code = String(formData.get("code") || "").trim();

  if (!name) return { error: "Subject name is required.", success: false };

  try {
    await prisma.subject.create({ 
      data: { name, code: code || null } 
    });
  } catch (error) {
    return { error: "Subject already exists.", success: false };
  }
  
  revalidatePath("/admin/exams");
  revalidatePath("/admin/subjects");
  return { error: null, success: true };
}

// Action to create an Exam
export async function createExamAction(_prev: ExamState, formData: FormData): Promise<ExamState> {
  await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  const term = String(formData.get("term") || "").trim();
  const year = parseInt(String(formData.get("year") || "0"), 10);

  if (!name || !term || isNaN(year)) {
    return { error: "Name, term, and year are required.", success: false };
  }

  try {
    await prisma.exam.create({ 
      data: { name, term, year } 
    });
  } catch (error) {
    return { error: "Could not create exam.", success: false };
  }
  
  revalidatePath("/admin/exams");
  return { error: null, success: true };
}