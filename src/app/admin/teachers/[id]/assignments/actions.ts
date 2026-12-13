"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

const classes = new Set([
  "Daycare", "Baby Class", "Middle Class", "Top Class",
  "P1", "P2", "P3", "P4", "P5", "P6", "P7",
]);

function assignmentPath(userId: string) {
  return `/admin/teachers/${encodeURIComponent(userId)}/assignments`;
}

export async function saveClassTeacherAssignment(formData: FormData) {
  await requireAdmin();

  const teacherId = String(formData.get("teacherId") || "");
  const classLevel = String(formData.get("classLevel") || "");
  const stream = String(formData.get("stream") || "").trim();

  if (!teacherId || !classes.has(classLevel)) {
    throw new Error("Choose a valid teacher and class.");
  }

  const profile = await prisma.teacherProfile.findUnique({
    where: { id: teacherId },
    select: { id: true, userId: true },
  });
  if (!profile?.userId) throw new Error("Teacher account not found.");

  const classOwner = await prisma.classTeacherAssignment.findUnique({
    where: { classLevel },
    select: { teacherId: true },
  });
  if (classOwner && classOwner.teacherId !== teacherId) {
    throw new Error(`${classLevel} already has a class teacher. Remove or reassign that responsibility before choosing this class.`);
  }

  await prisma.classTeacherAssignment.upsert({
    where: { teacherId },
    create: { teacherId, classLevel, stream: stream || null },
    update: { classLevel, stream: stream || null },
  });

  revalidatePath("/admin/teachers");
  revalidatePath(assignmentPath(profile.userId));
}

export async function removeClassTeacherAssignment(formData: FormData) {
  await requireAdmin();

  const teacherId = String(formData.get("teacherId") || "");
  if (!teacherId) throw new Error("Teacher is required.");

  const profile = await prisma.teacherProfile.findUnique({
    where: { id: teacherId },
    select: { userId: true },
  });
  if (!profile?.userId) throw new Error("Teacher account not found.");

  await prisma.classTeacherAssignment.deleteMany({ where: { teacherId } });
  revalidatePath("/admin/teachers");
  revalidatePath(assignmentPath(profile.userId));
}

export async function addTeacherSubjectAssignment(formData: FormData) {
  await requireAdmin();

  const teacherId = String(formData.get("teacherId") || "");
  const subjectId = String(formData.get("subjectId") || "");
  const classLevel = String(formData.get("classLevel") || "");
  const stream = String(formData.get("stream") || "").trim();

  if (!teacherId || !subjectId || !classes.has(classLevel)) {
    throw new Error("Choose a valid subject and class.");
  }

  const profile = await prisma.teacherProfile.findUnique({
    where: { id: teacherId },
    select: { userId: true },
  });
  if (!profile?.userId) throw new Error("Teacher account not found.");

  await prisma.teacherSubjectAssignment.upsert({
    where: {
      teacherId_subjectId_classLevel_stream: {
        teacherId,
        subjectId,
        classLevel,
        stream,
      },
    },
    create: { teacherId, subjectId, classLevel, stream },
    update: {},
  });

  revalidatePath("/admin/teachers");
  revalidatePath(assignmentPath(profile.userId));
}

export async function removeTeacherSubjectAssignment(formData: FormData) {
  await requireAdmin();

  const teacherId = String(formData.get("teacherId") || "");
  const assignmentId = String(formData.get("assignmentId") || "");
  if (!teacherId || !assignmentId) throw new Error("Assignment details are required.");

  const profile = await prisma.teacherProfile.findUnique({
    where: { id: teacherId },
    select: { userId: true },
  });
  if (!profile?.userId) throw new Error("Teacher account not found.");

  await prisma.teacherSubjectAssignment.deleteMany({
    where: { id: assignmentId, teacherId },
  });

  revalidatePath("/admin/teachers");
  revalidatePath(assignmentPath(profile.userId));
}
