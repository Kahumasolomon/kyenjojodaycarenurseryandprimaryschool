"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function getAuthorizedTeacher(userId: string) {
  return prisma.teacherProfile.findUnique({
    where: { userId },
    include: { subjectAssignments: true, classTeacherAssignment: true },
  });
}

async function canManageClassSubject(
  teacher: NonNullable<Awaited<ReturnType<typeof getAuthorizedTeacher>>>,
  classLevel: string,
  subjectId: string,
  stream: string,
) {
  const allocated = await prisma.classSubject.findFirst({ where: { classLevel, subjectId } });
  if (!allocated) return false;
  if (teacher.isHeadTeacher) return true;
  const subjectAssignment = teacher.subjectAssignments.some((item) =>
    item.subjectId === subjectId &&
    item.classLevel === classLevel &&
    ((item.stream || "") === stream || (item.stream || "") === "")
  );
  const classTeacher = teacher.classTeacherAssignment?.classLevel === classLevel &&
    (!teacher.classTeacherAssignment.stream || teacher.classTeacherAssignment.stream === stream);
  return subjectAssignment || classTeacher;
}

export async function saveMarksAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;
  const teacher = await getAuthorizedTeacher(user.id);
  if (!teacher) return;

  const examId = String(formData.get("examId") || "");
  const subjectId = String(formData.get("subjectId") || "");
  const classLevel = String(formData.get("classLevel") || "");
  const stream = String(formData.get("stream") || "");
  if (!examId || !subjectId || !classLevel) return;

  const exam = await prisma.exam.findUnique({ where: { id: examId }, select: { id: true } });
  if (!exam || !(await canManageClassSubject(teacher, classLevel, subjectId, stream))) return;

  const learnerIds = Array.from(new Set(formData.getAll("learnerIds").map(String)));
  const learners = await prisma.learnerProfile.findMany({
    where: { id: { in: learnerIds }, classLevel, status: "ACTIVE", ...(stream ? { stream } : {}) },
    select: { id: true },
  });
  if (learners.length !== learnerIds.length) return;

  for (const { id: learnerId } of learners) {
    const scoreRaw = String(formData.get(`score_${learnerId}`) ?? "").trim();
    if (scoreRaw === "") continue;
    const score = Number(scoreRaw);
    if (!Number.isInteger(score) || score < 0 || score > 100) continue;

    await prisma.mark.upsert({
      where: { examId_subjectId_learnerId: { examId, subjectId, learnerId } },
      update: { score, teacherId: teacher.id },
      create: { examId, subjectId, learnerId, score, teacherId: teacher.id },
    });
  }

  revalidatePath("/teacher/marks");
  revalidatePath("/teacher/learners");
  redirect(`/teacher/marks?classLevel=${encodeURIComponent(classLevel)}&stream=${encodeURIComponent(stream)}&subjectId=${encodeURIComponent(subjectId)}&examId=${encodeURIComponent(examId)}&saved=1`);
}

export async function deleteMarkAction(markId: string) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return { success: false, error: "Please sign in again." };
  const teacher = await getAuthorizedTeacher(user.id);
  if (!teacher) return { success: false, error: "Teacher account not found." };

  const mark = await prisma.mark.findUnique({
    where: { id: markId },
    include: { learner: { select: { classLevel: true, stream: true, status: true } } },
  });
  if (!mark) return { success: false, error: "This mark no longer exists." };
  const stream = mark.learner.stream || "";
  if (!(await canManageClassSubject(teacher, mark.learner.classLevel, mark.subjectId, stream))) {
    return { success: false, error: "You are not assigned to manage this class and subject." };
  }

  await prisma.mark.delete({ where: { id: mark.id } });
  revalidatePath("/teacher/marks");
  revalidatePath("/teacher/learners");
  return { success: true };
}
