"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type GradingState = { error: string | null; success: boolean };

export async function createGradeAction(_prev: GradingState, formData: FormData): Promise<GradingState> {
  await requireAdmin();

  const minScore = parseInt(String(formData.get("minScore") || "0"), 10);
  const maxScore = parseInt(String(formData.get("maxScore") || "0"), 10);
  const grade = String(formData.get("grade") || "").trim().toUpperCase();
  const comment = String(formData.get("comment") || "").trim();

  if (isNaN(minScore) || isNaN(maxScore) || !grade) {
    return { error: "Min score, Max score, and Grade are required.", success: false };
  }
  if (minScore > maxScore) {
    return { error: "Min score cannot be greater than Max score.", success: false };
  }

  try {
    await prisma.gradingScale.create({
      data: { minScore, maxScore, grade, comment: comment || null },
    });
  } catch (error) {
    return { error: "Could not save grade.", success: false };
  }

  revalidatePath("/admin/grading");
  return { error: null, success: true };
}

export async function deleteGradeAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) await prisma.gradingScale.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/grading");
}