"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword } from "@/lib/auth";
import { logAction } from "@/lib/audit";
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
  const admin = await requireAdmin();
  const id = String(formData.get("id") || "");
  
  if (id) {
    const learner = await prisma.learnerProfile.findUnique({ where: { id } });
    if (learner) {
      await prisma.learnerProfile.delete({ where: { id } }).catch(() => {});
      // LOG THE ACTION
      await logAction(admin.id, "DELETE_LEARNER", `Deleted learner ${learner.firstName} ${learner.lastName} (${learner.admissionNo})`);
    }
  }
  
  revalidatePath("/admin/learners");
  redirect("/admin/learners");
}

export async function createLearnerLoginAction(formData: FormData) {
  const admin = await requireAdmin();
  
  const learnerId = String(formData.get("id") || "");
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!learnerId || !email || !password) return;

  try {
    const passwordHash = await hashPassword(password);
    const learner = await prisma.learnerProfile.update({
      where: { id: learnerId },
      data: {
        user: {
          create: { name: "Learner", email, passwordHash, role: "LEARNER" }
        }
      }
    });
    await logAction(admin.id, "CREATE_LEARNER_LOGIN", `Created login for ${learner.firstName} ${learner.lastName} (${email})`);
  } catch (error) {
    console.error("Failed to create learner login", error);
  }
  
  revalidatePath("/admin/learners");
}