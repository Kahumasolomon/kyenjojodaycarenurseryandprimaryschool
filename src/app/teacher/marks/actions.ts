"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function saveMarksAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { subjectAssignments: true },
  });
  if (!teacher) return;

  const examId = String(formData.get("examId") || "");
  const subjectId = String(formData.get("subjectId") || "");
  const classLevel = String(formData.get("classLevel") || "");\n  const stream = String(formData.get("stream") || "");
  if (!examId || !subjectId || !classLevel) return;

  const classSubject = await prisma.classSubject.findFirst({ where: { classLevel, subjectId } });
  if (!classSubject) return;

  const assignment = teacher.subjectAssignments.find((item) =>
    item.subjectId === subjectId && item.classLevel === classLevel && (item.stream || "") === stream
  );
  if (!teacher.isHeadTeacher && !assignment) return;

  const learnerIds = Array.from(new Set(formData.getAll("learnerIds").map(String)));
  const learners = await prisma.learnerProfile.findMany({
    where: { id: { in: learnerIds }, classLevel, status: "ACTIVE", ...(stream ? { stream } : {}) },
    select: { id: true },
  });
  if (learners.length !== learnerIds.length) return;

  for (const { id: learnerId } of learners) {
    const scoreRaw = String(formData.get(`score_${learnerId}`) || "");
    if (scoreRaw === "") continue;
    const score = parseInt(scoreRaw, 10);
    if (isNaN(score) || score < 0 || score > 100) continue;

    await prisma.mark.upsert({
      where: { examId_subjectId_learnerId: { examId, subjectId, learnerId } },
      update: { score, teacherId: teacher.id },
      create: { examId, subjectId, learnerId, score, teacherId: teacher.id },
    });
  }

  revalidatePath("/teacher/marks");
}
