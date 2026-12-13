"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type TeacherLearnerState = { error: string | null; success: boolean };

const validClasses = new Set(["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"]);

async function getTeacher() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return null;
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true },
  });
  return teacher ? { user, teacher } : null;
}

function canManageClass(
  teacher: { isHeadTeacher: boolean; classTeacherAssignment: { classLevel: string; stream: string | null } | null },
  classLevel: string,
  stream: string | null
) {
  if (teacher.isHeadTeacher) return true;
  const assignment = teacher.classTeacherAssignment;
  return !!assignment &&
    assignment.classLevel === classLevel &&
    (!assignment.stream || assignment.stream === stream);
}

function isUniqueConflict(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error &&
    (error as { code?: unknown }).code === "P2002";
}

export async function createTeacherLearnerAction(
  _prev: TeacherLearnerState,
  formData: FormData
): Promise<TeacherLearnerState> {
  const context = await getTeacher();
  if (!context) return { error: "You are not authorised to add learners.", success: false };

  const admissionNo = String(formData.get("admissionNo") || "").trim();
  const firstName = String(formData.get("firstName") || "").trim();
  const middleName = String(formData.get("middleName") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  const classLevel = String(formData.get("classLevel") || "").trim();
  const requestedStream = String(formData.get("stream") || "").trim();
  const stream = context.teacher.classTeacherAssignment?.stream || requestedStream || null;

  if (!admissionNo || !firstName || !lastName || !classLevel || !validClasses.has(classLevel)) {
    return { error: "Admission number, first name, last name and class are required.", success: false };
  }
  if (!canManageClass(context.teacher, classLevel, stream)) {
    return { error: "Only the Head Teacher or the Class Teacher assigned to this class can add learners.", success: false };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const learner = await tx.learnerProfile.create({
        data: { admissionNo, firstName, middleName: middleName || null, lastName, classLevel, stream, status: "ACTIVE" },
      });
      const currentYear = await tx.academicYear.findFirst({ where: { isCurrent: true }, select: { id: true } });
      if (currentYear) {
        await tx.enrollment.create({
          data: { learnerId: learner.id, academicYearId: currentYear.id, classLevel, stream, status: "ACTIVE" },
        });
      }
    });
  } catch (error) {
    if (isUniqueConflict(error)) return { error: "That admission number is already in use.", success: false };
    return { error: "The learner could not be added. Please try again or contact the Admin.", success: false };
  }

  revalidatePath("/teacher/learners");
  revalidatePath("/teacher");
  revalidatePath("/admin/learners");
  return { error: null, success: true };
}

export async function updateTeacherLearnerAction(
  _prev: TeacherLearnerState,
  formData: FormData
): Promise<TeacherLearnerState> {
  const context = await getTeacher();
  if (!context) return { error: "You are not authorised to edit learners.", success: false };

  const id = String(formData.get("id") || "").trim();
  const firstName = String(formData.get("firstName") || "").trim();
  const middleName = String(formData.get("middleName") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  if (!id || !firstName || !lastName) {
    return { error: "First name and last name are required.", success: false };
  }

  const learner = await prisma.learnerProfile.findUnique({
    where: { id },
    select: { id: true, classLevel: true, stream: true },
  });
  if (!learner || !canManageClass(context.teacher, learner.classLevel, learner.stream)) {
    return { error: "You can only edit learners in your assigned class.", success: false };
  }

  try {
    await prisma.learnerProfile.update({
      where: { id },
      data: { firstName, middleName: middleName || null, lastName },
    });
  } catch {
    return { error: "The learner details could not be updated. Please try again.", success: false };
  }

  revalidatePath("/teacher/learners");
  revalidatePath("/teacher");
  revalidatePath("/admin/learners");
  return { error: null, success: true };
}
