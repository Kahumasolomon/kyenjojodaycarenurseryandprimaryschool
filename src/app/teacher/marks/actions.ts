"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

export async function saveMarksAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;

  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id } });
  if (!teacher) return;

  const examId = String(formData.get("examId") || "");
  const subjectId = String(formData.get("subjectId") || "");
  
  if (!examId || !subjectId) return;

  const learnerIds = formData.getAll("learnerIds") as string[];

  for (const learnerId of learnerIds) {
    const scoreRaw = String(formData.get(`score_${learnerId}`) || "");
    if (scoreRaw === "") continue; // Skip blank scores
    const score = parseInt(scoreRaw, 10);
    
    if (isNaN(score) || score < 0 || score > 100) continue; // Skip invalid scores

    await prisma.mark.upsert({
      where: { examId_subjectId_learnerId: { examId, subjectId, learnerId } },
      update: { score, teacherId: teacher.id },
      create: { examId, subjectId, learnerId, score, teacherId: teacher.id },
    });
  }

  revalidatePath("/teacher/marks");
}