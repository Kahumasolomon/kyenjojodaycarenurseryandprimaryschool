"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type LearnerState = { error: string | null; success: boolean };

export async function createLearnerAction(_prev: LearnerState, formData: FormData): Promise<LearnerState> {
  await requireAdmin();

  const admissionNo = String(formData.get("admissionNo") || "").trim();
  const firstName = String(formData.get("firstName") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  const dateOfBirthRaw = String(formData.get("dateOfBirth") || "");
  const classLevel = String(formData.get("classLevel") || "").trim();
  const stream = String(formData.get("stream") || "").trim();

  if (!admissionNo || !firstName || !lastName || !classLevel) {
    return { error: "Admission No, First Name, Last Name, and Class are required.", success: false };
  }

  const dateOfBirth = dateOfBirthRaw ? new Date(dateOfBirthRaw) : null;
  if (dateOfBirthRaw && isNaN(dateOfBirth!.getTime())) {
    return { error: "Invalid Date of Birth.", success: false };
  }

  try {
    await prisma.learnerProfile.create({
      data: {
        admissionNo,
        firstName,
        lastName,
        dateOfBirth,
        classLevel,
        stream: stream || null,
      },
    });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return { error: "A learner with this Admission Number already exists.", success: false };
    }
    return { error: "Could not admit learner. Try again.", success: false };
  }

  revalidatePath("/admin/learners");
  return { error: null, success: true };
}

export async function deleteLearnerAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) await prisma.learnerProfile.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/learners");
  redirect("/admin/learners");
}