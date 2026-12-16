"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { sendNotificationToGuardians } from "@/lib/notifications";

export async function saveAttendanceAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true },
  });
  if (!teacher) return;

  const classLevel = String(formData.get("classLevel") || "");
  if (!classLevel) return;
  if (!teacher.isHeadTeacher && teacher.classTeacherAssignment?.classLevel !== classLevel) return;

  const learnerIds = Array.from(new Set(formData.getAll("learnerIds").map(String)));
  if (learnerIds.length === 0) return;

  const learners = await prisma.learnerProfile.findMany({
    where: {
      id: { in: learnerIds },
      classLevel,
      status: "ACTIVE",
      ...(teacher.isHeadTeacher ? {} : teacher.classTeacherAssignment?.stream ? { stream: teacher.classTeacherAssignment.stream } : {}),
    },
    select: { id: true, firstName: true, lastName: true },
  });
  if (learners.length !== learnerIds.length) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const previous = await prisma.attendance.findMany({
    where: { learnerId: { in: learnerIds }, date: today },
    select: { learnerId: true, status: true },
  });
  const previousStatus = new Map(previous.map((item) => [item.learnerId, item.status]));
  const requestedStatuses = new Map(learners.map(({ id }) => {
    const requested = String(formData.get(`status_${id}`) || "PRESENT");
    return [id, ["PRESENT", "ABSENT", "LATE"].includes(requested) ? requested : "PRESENT"] as const;
  }));

  await prisma.$transaction(
    learners.map(({ id: learnerId }) => {
      const status = requestedStatuses.get(learnerId) || "PRESENT";
      return prisma.attendance.upsert({
        where: { learnerId_date: { learnerId, date: today } },
        update: { status, teacherId: teacher.id },
        create: { learnerId, date: today, status, teacherId: teacher.id },
      });
    })
  );

  const dateLabel = today.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  await Promise.all(learners.map((learner) => {
    const status = requestedStatuses.get(learner.id) || "PRESENT";
    if (previousStatus.get(learner.id) === status) return Promise.resolve();
    return sendNotificationToGuardians(
      learner.id,
      "Attendance recorded",
      `Attendance for ${learner.firstName} ${learner.lastName} was marked ${status.toLowerCase()} on ${dateLabel}.`
    );
  }));

  revalidatePath("/teacher");
}
