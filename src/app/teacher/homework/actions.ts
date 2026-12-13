"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type HomeworkState = { error: string | null; success: boolean };

export async function createHomeworkAction(_prev: HomeworkState, formData: FormData): Promise<HomeworkState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return { error: "Unauthorized", success: false };

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { subjectAssignments: true, classTeacherAssignment: true },
  });
  if (!teacher) return { error: "Teacher profile not found.", success: false };

  const assignmentKey = String(formData.get("assignmentKey") || "");
  const [classLevel, subjectId] = assignmentKey.split("|");
  const title = String(formData.get("title") || "").trim();
  const description = String(formData.get("description") || "").trim();
  const dueDateRaw = String(formData.get("dueDate") || "");

  if (!classLevel || !subjectId || !title || !description || !dueDateRaw) {
    return { error: "Choose a subject and class, then complete all fields.", success: false };
  }

  const classSubject = await prisma.classSubject.findFirst({
    where: { classLevel, subjectId },
    include: { subject: true },
  });
  if (!classSubject) return { error: "That subject is not allocated to the selected class.", success: false };

  const subjectAssigned = teacher.subjectAssignments.some((item) => item.classLevel === classLevel && item.subjectId === subjectId);
  const isClassTeacher = teacher.classTeacherAssignment?.classLevel === classLevel;
  if (!teacher.isHeadTeacher && !subjectAssigned && !isClassTeacher) {
    return { error: "You are not assigned to this class or subject.", success: false };
  }

  const dueDate = new Date(dueDateRaw);
  if (isNaN(dueDate.getTime())) return { error: "Invalid due date.", success: false };

  try {
    await prisma.homework.create({
      data: { classLevel, subject: classSubject.subject.name, title, description, dueDate, teacherId: teacher.id },
    });
  } catch {
    return { error: "Could not save homework.", success: false };
  }

  revalidatePath("/teacher/homework");
  return { error: null, success: true };
}
