"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { isConfiguredStream } from "@/lib/streams";

export type AssignmentState = { error: string | null; success: boolean };

export async function saveClassTeacherAssignmentAction(_prev: AssignmentState, formData: FormData): Promise<AssignmentState> {
  await requireAdmin();
  const teacherId = String(formData.get("teacherId") || "");
  const userId = String(formData.get("userId") || "");
  const classLevel = String(formData.get("classLevel") || "");
  const stream = String(formData.get("stream") || "").trim();
  if (!teacherId || !classLevel) return { error: "Choose a class.", success: false };
  if (stream && !(await isConfiguredStream(classLevel, stream))) return { error: "Choose a stream created by Admin for the selected class.", success: false };
  const owner = await prisma.classTeacherAssignment.findFirst({ where: stream ? { classLevel, OR: [{ stream }, { stream: "" }] } : { classLevel }, select: { teacherId: true, stream: true } });
  if (owner && owner.teacherId !== teacherId) return { error: "That class or stream already has a Class Teacher.", success: false };

  try {
    await prisma.classTeacherAssignment.upsert({
      where: { teacherId },
      update: { classLevel, stream },
      create: { teacherId, classLevel, stream },
    });
  } catch (error: any) {
    if (error.code === "P2002") return { error: "That class already has a Class Teacher, or this teacher already has another class assignment.", success: false };
    return { error: "Could not save the Class Teacher assignment.", success: false };
  }

  revalidatePath("/admin/teachers");
  revalidatePath(`/admin/teachers/${userId}/assignments`);
  revalidatePath("/teacher");
  return { error: null, success: true };
}

export async function removeClassTeacherAssignmentAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const teacherId = String(formData.get("teacherId") || "");
  const userId = String(formData.get("userId") || "");
  if (teacherId) await prisma.classTeacherAssignment.deleteMany({ where: { teacherId } });
  revalidatePath("/admin/teachers");
  revalidatePath(`/admin/teachers/${userId}/assignments`);
  revalidatePath("/teacher");
}

export async function addTeacherSubjectAssignmentAction(_prev: AssignmentState, formData: FormData): Promise<AssignmentState> {
  await requireAdmin();
  const teacherId = String(formData.get("teacherId") || "");
  const userId = String(formData.get("userId") || "");
  const subjectId = String(formData.get("subjectId") || "");
  const classLevel = String(formData.get("classLevel") || "");
  const stream = String(formData.get("stream") || "").trim();
  if (!teacherId || !subjectId || !classLevel) return { error: "Choose a subject and class.", success: false };

  const classSubject = await prisma.classSubject.findFirst({ where: { classLevel, subjectId } });
  if (!classSubject) return { error: "This subject is not allocated to the selected class. Allocate it under Admin → Subjects first.", success: false };

  try {
    await prisma.teacherSubjectAssignment.create({
      data: { teacherId, subjectId, classLevel, stream },
    });
  } catch (error: any) {
    if (error.code === "P2002") return { error: "This teacher already has that subject assignment for the selected class and stream.", success: false };
    return { error: "Could not add the subject assignment.", success: false };
  }

  revalidatePath("/admin/teachers");
  revalidatePath(`/admin/teachers/${userId}/assignments`);
  revalidatePath("/teacher");
  return { error: null, success: true };
}

export async function removeTeacherSubjectAssignmentAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const teacherId = String(formData.get("teacherId") || "");
  const userId = String(formData.get("userId") || "");
  if (id) await prisma.teacherSubjectAssignment.deleteMany({ where: { id, teacherId } });
  revalidatePath("/admin/teachers");
  revalidatePath(`/admin/teachers/${userId}/assignments`);
  revalidatePath("/teacher");
}
