"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

export type SubjectAttendanceResult = { success: boolean; message: string };

export async function saveSubjectAttendanceAction(formData: FormData): Promise<SubjectAttendanceResult> {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return { success: false, message: "You are not authorized to record subject attendance." };

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { subjectAssignments: true },
  });
  if (!teacher) return { success: false, message: "Teacher profile not found." };

  const subjectId = String(formData.get("subjectId") || "");
  const classLevel = String(formData.get("classLevel") || "");
  const stream = String(formData.get("stream") || "");
  const learnerIds = Array.from(new Set(formData.getAll("learnerIds").map(String)));
  if (!subjectId || !classLevel || learnerIds.length === 0) {
    return { success: false, message: "Choose a class and subject, then scan at least one learner." };
  }

  const classSubject = await prisma.classSubject.findFirst({ where: { classLevel, subjectId } });
  if (!classSubject) return { success: false, message: "That subject is not allocated to the selected class." };

  const assigned = teacher.subjectAssignments.some((assignment) =>
    assignment.subjectId === subjectId &&
    assignment.classLevel === classLevel &&
    (!assignment.stream || assignment.stream === stream)
  );
  if (!teacher.isHeadTeacher && !assigned) {
    return { success: false, message: "You are not assigned to teach this subject in this class." };
  }

  const classLearners = await prisma.learnerProfile.findMany({
    where: {
      classLevel,
      status: "ACTIVE",
      ...(stream ? { stream } : {}),
    },
    select: { id: true },
  });
  const classLearnerIds = new Set(classLearners.map((learner) => learner.id));
  if (learnerIds.some((id) => !classLearnerIds.has(id))) {
    return { success: false, message: "One or more scanned learners are not active members of this class or stream." };
  }
  const learners = learnerIds.map((id) => ({ id }));

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  try {
    const session = await prisma.subjectAttendanceSession.upsert({
      where: {
        teacherId_subjectId_classLevel_stream_date: {
          teacherId: teacher.id,
          subjectId,
          classLevel,
          stream,
          date: today,
        },
      },
      update: {},
      create: { teacherId: teacher.id, subjectId, classLevel, stream, date: today },
    });

    await prisma.subjectAttendance.createMany({
      data: classLearners.map((learner) => ({ sessionId: session.id, learnerId: learner.id, status: "ABSENT" })),
      skipDuplicates: true,
    });

    await prisma.$transaction(
      learners.map((learner) =>
        prisma.subjectAttendance.upsert({
          where: { sessionId_learnerId: { sessionId: session.id, learnerId: learner.id } },
          update: { status: "PRESENT", markedAt: new Date() },
          create: { sessionId: session.id, learnerId: learner.id, status: "PRESENT" },
        })
      )
    );
  } catch {
    return { success: false, message: "Could not save subject attendance. Please try again." };
  }

  revalidatePath("/teacher/subject-attendance");
  revalidatePath("/teacher");
  return { success: true, message: `Saved attendance for ${learners.length} learner(s) in ${classLevel}.` };
}
