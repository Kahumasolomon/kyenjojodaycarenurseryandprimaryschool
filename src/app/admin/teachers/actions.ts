"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { hashPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export type TeacherState = { error: string | null; success: boolean; message?: string };
export type DeleteTeacherState = { error: string | null; success: boolean };

const classes = new Set([
  "Daycare", "Baby Class", "Middle Class", "Top Class",
  "P1", "P2", "P3", "P4", "P5", "P6", "P7",
]);

function isUniqueConflict(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error &&
    (error as { code?: unknown }).code === "P2002";
}

function databaseErrorMessage(error: unknown, fallback: string) {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String((error as { code?: unknown }).code)
    : "";
  if (code === "P2021" || code === "P2022") {
    return "The teacher database is not fully up to date. No changes were saved. Please contact the system administrator.";
  }
  if (code === "P2025") {
    return "This teacher account could not be found. Refresh the page and try again.";
  }
  return fallback;
}

export async function createTeacherAction(_prev: TeacherState, formData: FormData): Promise<TeacherState> {
  await requireAdmin();

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const assignedClass = String(formData.get("assignedClass") || "").trim();
  const assignedStream = String(formData.get("assignedStream") || "").trim();
  const isHeadTeacher = formData.get("isHeadTeacher") === "true";
  const location = Object.fromEntries(["country","region","district","county","subcounty","parish","village"].map((key) => [key, String(formData.get(key) || "").trim() || null]));

  if (!name || !email || !password) {
    return { error: "Name, email, and password are required.", success: false };
  }
  if (password.length < 8) {
    return { error: "The password must contain at least 8 characters.", success: false };
  }
  if (assignedClass && !classes.has(assignedClass)) {
    return { error: "Choose a valid class or leave the class field blank.", success: false };
  }

  try {
    const passwordHash = await hashPassword(password);
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "TEACHER",
        ...location,
        teacherProfile: {
          create: {
            assignedClass: assignedClass || null,
            assignedStream: assignedStream || null,
            isHeadTeacher,
          },
        },
      },
    });
    revalidatePath("/admin/teachers");
    return { error: null, success: true, message: "Teacher account created successfully." };
  } catch (error) {
    if (isUniqueConflict(error)) return { error: "A user with this email already exists. Use a different email address.", success: false };
    return { error: databaseErrorMessage(error, "Could not create the teacher account. Please try again."), success: false };
  }
}

export async function updateTeacherAction(_prev: TeacherState, formData: FormData): Promise<TeacherState> {
  await requireAdmin();

  const id = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const assignedClass = String(formData.get("assignedClass") || "").trim();
  const assignedStream = String(formData.get("assignedStream") || "").trim();
  const isHeadTeacher = formData.get("isHeadTeacher") === "true";
  const location = Object.fromEntries(["country","region","district","county","subcounty","parish","village"].map((key) => [key, String(formData.get(key) || "").trim() || null]));

  if (!id || !name || !email) {
    return { error: "Teacher name and email are required.", success: false };
  }
  if (password && password.length < 8) {
    return { error: "A new password must contain at least 8 characters.", success: false };
  }
  if (assignedClass && !classes.has(assignedClass)) {
    return { error: "Choose a valid class or leave the class field blank.", success: false };
  }

  try {
    const updateData: { name: string; email: string; passwordHash?: string; country?: string | null; region?: string | null; district?: string | null; county?: string | null; subcounty?: string | null; parish?: string | null; village?: string | null } = { name, email, ...location };
    if (password) updateData.passwordHash = await hashPassword(password);

    await prisma.user.update({
      where: { id, role: "TEACHER" },
      data: {
        ...updateData,
        teacherProfile: {
          upsert: {
            create: {
              assignedClass: assignedClass || null,
              assignedStream: assignedStream || null,
              isHeadTeacher,
            },
            update: {
              assignedClass: assignedClass || null,
              assignedStream: assignedStream || null,
              isHeadTeacher,
            },
          },
        },
      },
    });
    revalidatePath("/admin/teachers");
    revalidatePath(`/admin/teachers/${encodeURIComponent(id)}/assignments`);
    return { error: null, success: true, message: "Teacher account updated successfully." };
  } catch (error) {
    if (isUniqueConflict(error)) return { error: "This email address is already in use by another account.", success: false };
    return { error: databaseErrorMessage(error, "Could not update the teacher account. Please try again."), success: false };
  }
}

export async function deleteTeacherAction(formData: FormData): Promise<DeleteTeacherState> {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) return { error: "Teacher details are missing. Refresh the page and try again.", success: false };

  try {
    const result = await prisma.user.deleteMany({ where: { id, role: "TEACHER" } });
    if (!result.count) return { error: "This teacher account was not found. Refresh the page and try again.", success: false };

    revalidatePath("/admin/teachers");
    return { error: null, success: true };
  } catch (error) {
    return { error: databaseErrorMessage(error, "The teacher account could not be deleted. Check whether it is linked to other school records, then try again."), success: false };
  }
}
