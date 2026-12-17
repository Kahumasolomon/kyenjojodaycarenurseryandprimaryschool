"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { sendNotificationToGuardians } from "@/lib/notifications";

export type SubjectAttendanceResult = { success: boolean; message: string };

export async function saveSubjectAttendanceAction(formData: FormData): Promise<SubjectAttendanceResult> {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return { success: false, message: "You are not authorized to record subject attendance." };
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id }, include: { subjectAssignments: true } });
  if (!teacher) return { success: false, message: "Teacher profile not found." };

  const subjectId = String(formData.get("subjectId") || "");
  const classLevel = String(formData.get("classLevel") || "");
  const stream = String(formData.get("stream") || "");
  const learnerIds = Array.from(new Set(formData.getAll("learnerIds").map(String)));
  if (!subjectId || !classLevel || !learnerIds.length) return { success: false, message: "Choose a class and subject, then scan at least one learner." };

  const classSubject = await prisma.classSubject.findFirst({ where: { classLevel, subjectId }, include: { subject: { select: { name: true } } } });
  if (!classSubject) return { success: false, message: "That subject is not allocated to the selected class." };
  const assigned = teacher.subjectAssignments.some((assignment) => assignment.subjectId === subjectId && assignment.classLevel === classLevel && (!assignment.stream || assignment.stream === stream));
  if (!teacher.isHeadTeacher && !assigned) return { success: false, message: "You are not assigned to teach this subject in this class." };

  const classLearners = await prisma.learnerProfile.findMany({
    where: { classLevel, status: "ACTIVE", ...(stream ? { stream } : {}) },
    select: { id: true, firstName: true, lastName: true },
  });
  const classLearnerIds = new Set(classLearners.map((learner) => learner.id));
  if (learnerIds.some((id) => !classLearnerIds.has(id))) return { success: false, message: "One or more scanned learners are not active members of this class or stream." };

  const now = new Date();
  const dateKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kampala", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const today = new Date(dateKey + "T00:00:00.000Z");
  try {
    const session = await prisma.subjectAttendanceSession.upsert({
      where: { subjectId_classLevel_stream_date: { subjectId, classLevel, stream, date: today } },
      update: { teacherId: teacher.id },
      create: { teacherId: teacher.id, subjectId, classLevel, stream, date: today },
    });
    const previous = await prisma.subjectAttendance.findMany({
      where: { sessionId: session.id, learnerId: { in: classLearners.map((learner) => learner.id) } },
      select: { learnerId: true, status: true },
    });
    const previousStatus = new Map(previous.map((item) => [item.learnerId, item.status]));
    await prisma.subjectAttendance.createMany({
      data: classLearners.map((learner) => ({ sessionId: session.id, learnerId: learner.id, status: "ABSENT" })),
      skipDuplicates: true,
    });
    await prisma.$transaction(learnerIds.map((learnerId) =>
      prisma.subjectAttendance.upsert({
        where: { sessionId_learnerId: { sessionId: session.id, learnerId } },
        update: { status: "PRESENT", markedAt: new Date() },
        create: { sessionId: session.id, learnerId, status: "PRESENT" },
      })
    ));
    const changedLearners = classLearners.filter((learner) => {
      const nextStatus = learnerIds.includes(learner.id) ? "PRESENT" : "ABSENT";
      return previousStatus.get(learner.id) !== nextStatus;
    });
    await Promise.all(changedLearners.map((learner) => {
      const status = learnerIds.includes(learner.id) ? "present" : "absent";
      return sendNotificationToGuardians(
        learner.id,
        "Lesson attendance recorded",
        `${learner.firstName} ${learner.lastName} (${classLevel}) was marked ${status} for ${classSubject.subject.name}.`
      );
    }));
  } catch (error) {
    console.error("Subject attendance save failed", error);
    return { success: false, message: "Could not save subject attendance. Please try again." };
  }

  revalidatePath("/teacher/subject-attendance");
  revalidatePath("/teacher");
  return { success: true, message: `Saved attendance for ${learnerIds.length} learner(s) in ${classLevel}.` };
}