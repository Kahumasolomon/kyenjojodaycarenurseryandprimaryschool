"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type TeacherState = { error: string | null; success: boolean };

export async function createTeacherAction(_prev: TeacherState, formData: FormData): Promise<TeacherState> {
  await requireAdmin();

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const assignedClass = String(formData.get("assignedClass") || "").trim();
  const assignedStream = String(formData.get("assignedStream") || "").trim();

  const isHeadTeacher = formData.get("isHeadTeacher") === "true";

  if (!name || !email || !password) {
    return { error: "Name, email, and password are required.", success: false };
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
            assignedClass: assignedClass || null,
            assignedStream: assignedStream || null,
            isHeadTeacher,
          },
        },
      },
    });
  } catch (error: any) {
    if (error.code === 'P2002') return { error: "A user with this email already exists.", success: false };
    return { error: "Could not create teacher account.", success: false };
  }

  revalidatePath("/admin/teachers");
  return { error: null, success: true };
}

export async function updateTeacherAction(_prev: TeacherState, formData: FormData): Promise<TeacherState> {
  await requireAdmin();

  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "").trim();
  const assignedClass = String(formData.get("assignedClass") || "").trim();
  const assignedStream = String(formData.get("assignedStream") || "").trim();

  const isHeadTeacher = formData.get("isHeadTeacher") === "true";

  if (!id || !name || !email) {
    return { error: "Name and email are required.", success: false };
  }

  try {
    let updateData: any = { name, email };
    
    // Only update password if a new one was typed in
    if (password) {
      updateData.passwordHash = await hashPassword(password);
    }

    await prisma.user.update({
      where: { id },
      data: {
        ...updateData,
        teacherProfile: {
          update: {
            assignedClass: assignedClass || null,
            assignedStream: assignedStream || null,
            isHeadTeacher,
          },
        },
      },
    });
  } catch (error: any) {
    if (error.code === 'P2002') return { error: "This email is already in use.", success: false };
    return { error: "Could not update teacher.", success: false };
  }

  revalidatePath("/admin/teachers");
  return { error: null, success: true };
}

export async function deleteTeacherAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (id) {
    // Deleting the User automatically deletes the TeacherProfile (Cascade)
    await prisma.user.delete({ where: { id } }).catch(() => {});
  }
  revalidatePath("/admin/teachers");
  redirect("/admin/teachers");
}