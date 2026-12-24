"use server";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { getSchoolStreams, isConfiguredStream } from "@/lib/streams";

export type AssignmentActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

const classes = new Set([
  "Daycare", "Baby Class", "Middle Class", "Top Class",
  "P1", "P2", "P3", "P4", "P5", "P6", "P7",
]);

function assignmentPath(userId: string) {
  return `/admin/teachers/${encodeURIComponent(userId)}/assignments`;
}

function friendlyDatabaseError(error: unknown, fallback: string): string {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String((error as { code?: unknown }).code)
    : "";

  if (code === "P2002") {
    return "This assignment already exists or the selected class already has a class teacher. Review the current assignments and try again.";
  }
  if (code === "P2021" || code === "P2022") {
    return "The teacher assignment database is not fully up to date. No change was saved. Please contact the system administrator.";
  }
  if (code === "P2025") {
    return "The teacher or assignment could not be found. Refresh the page and try again.";
  }
  return fallback;
}

export async function saveClassTeacherAssignment(formData: FormData): Promise<AssignmentActionResult> {
  await requireAdmin();

  const teacherId = String(formData.get("teacherId") || "");
  const classLevel = String(formData.get("classLevel") || "");
  const stream = String(formData.get("stream") || "").trim();
  const configuredStreams = await getSchoolStreams();
  const classHasStreams = configuredStreams.some((item) => item.classLevel === classLevel);

  if (!teacherId || !classes.has(classLevel)) {
    return { ok: false, message: "Choose a valid teacher and class." };
  }

  try {
    const profile = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: { id: true, userId: true },
    });
    if (!profile?.userId) return { ok: false, message: "Teacher account not found. Refresh the page and try again." };

    if (classHasStreams && !stream) return { ok: false, message: `Choose a stream for ${classLevel}. This class has configured streams.` };
    if (stream && !(await isConfiguredStream(classLevel, stream))) {
      return { ok: false, message: "Choose a stream created by Admin for the selected class." };
    }
    const classOwner = await prisma.classTeacherAssignment.findFirst({
      where: stream
        ? { classLevel, OR: [{ stream }, { stream: null }] }
        : { classLevel },
      select: { teacherId: true, stream: true },
    });
    if (classOwner && classOwner.teacherId !== teacherId) {
      return {
        ok: false,
        message: `${classLevel}${classOwner.stream ? " " + classOwner.stream : " (all streams)"} already has a class teacher. Remove or reassign that responsibility before choosing this allocation.`,
      };
    }

    await prisma.classTeacherAssignment.upsert({
      where: { teacherId },
      create: { teacherId, classLevel, stream: stream || null },
      update: { classLevel, stream: stream || null },
    });

    revalidatePath("/admin/teachers");
    revalidatePath("/teacher/learners");
    revalidatePath(assignmentPath(profile.userId));
    return { ok: true, message: `Class teacher responsibility saved for ${classLevel}.` };
  } catch (error) {
    return { ok: false, message: friendlyDatabaseError(error, "The class teacher responsibility could not be saved. Please try again.") };
  }
}

export async function removeClassTeacherAssignment(formData: FormData): Promise<AssignmentActionResult> {
  await requireAdmin();

  const teacherId = String(formData.get("teacherId") || "");
  if (!teacherId) return { ok: false, message: "Teacher details are missing. Refresh the page and try again." };

  try {
    const profile = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: { userId: true },
    });
    if (!profile?.userId) return { ok: false, message: "Teacher account not found. Refresh the page and try again." };

    await prisma.classTeacherAssignment.deleteMany({ where: { teacherId } });
    revalidatePath("/admin/teachers");
    revalidatePath("/teacher/learners");
    revalidatePath(assignmentPath(profile.userId));
    return { ok: true, message: "Class teacher responsibility removed." };
  } catch (error) {
    return { ok: false, message: friendlyDatabaseError(error, "The class teacher responsibility could not be removed. Please try again.") };
  }
}

export async function addTeacherSubjectAssignment(formData: FormData): Promise<AssignmentActionResult> {
  await requireAdmin();

  const teacherId = String(formData.get("teacherId") || "");
  const subjectId = String(formData.get("subjectId") || "");
  const classLevel = String(formData.get("classLevel") || "");
  const stream = String(formData.get("stream") || "").trim();

  if (!teacherId || !subjectId || !classes.has(classLevel)) {
    return { ok: false, message: "Choose a valid subject and class." };
  }

  try {
    const profile = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: { userId: true },
    });
    if (!profile?.userId) return { ok: false, message: "Teacher account not found. Refresh the page and try again." };

    if (stream && !(await isConfiguredStream(classLevel, stream))) {
      return { ok: false, message: "Choose a stream created by Admin for the selected class." };
    }

    const allocatedSubject = await prisma.classSubject.findUnique({
      where: { classLevel_subjectId: { classLevel, subjectId } },
      select: { id: true },
    });
    if (!allocatedSubject) {
      return {
        ok: false,
        message: `This subject is not allocated to ${classLevel}. Choose a subject allocated to that class in Class Subjects first.`,
      };
    }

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
    revalidatePath("/teacher/learners");
    revalidatePath(assignmentPath(profile.userId));
    return { ok: true, message: `Subject assignment saved for ${classLevel}. Existing assignments were kept.` };
  } catch (error) {
    return { ok: false, message: friendlyDatabaseError(error, "The subject assignment could not be saved. Please try again.") };
  }
}

export async function removeTeacherSubjectAssignment(formData: FormData): Promise<AssignmentActionResult> {
  await requireAdmin();

  const teacherId = String(formData.get("teacherId") || "");
  const assignmentId = String(formData.get("assignmentId") || "");
  if (!teacherId || !assignmentId) {
    return { ok: false, message: "Assignment details are missing. Refresh the page and try again." };
  }

  try {
    const profile = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: { userId: true },
    });
    if (!profile?.userId) return { ok: false, message: "Teacher account not found. Refresh the page and try again." };

    const result = await prisma.teacherSubjectAssignment.deleteMany({
      where: { id: assignmentId, teacherId },
    });

    revalidatePath("/admin/teachers");
    revalidatePath("/teacher/learners");
    revalidatePath(assignmentPath(profile.userId));
    return result.count
      ? { ok: true, message: "Subject assignment removed." }
      : { ok: false, message: "That assignment was already removed. Refresh the page to see the latest assignments." };
  } catch (error) {
    return { ok: false, message: friendlyDatabaseError(error, "The subject assignment could not be removed. Please try again.") };
  }
}
