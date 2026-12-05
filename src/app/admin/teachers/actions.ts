"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export type TeacherState = { error: string | null; success: boolean };

export async function createTeacherAction(_prev: TeacherState, formData: FormData): Promise<TeacherState> {
  await requireAdmin();

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const assignedClass = String(formData.get("assignedClass") || "").trim();
  const assignedStream = String(formData.get("assignedStream") || "").trim();

  if (!name || !email || !password || !assignedClass) {
    return { error: "Name, email, password, and class are required.", success: false };
  }

  try {
    const passwordHash = await hashPassword(password);
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "TEACHER",
        teacherProfile: {
          create: {
            assignedClass,
            assignedStream: assignedStream || null,
          },
        },
      },
    });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return { error: "A user with this email already exists.", success: false };
    }
    return { error: "Could not create teacher account.", success: false };
  }

  revalidatePath("/admin/teachers");
  return { error: null, success: true };
}