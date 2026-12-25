"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { sendNotificationToGuardians, sendDailyClassSummaryToAdmins } from "@/lib/notifications";

export async function saveAttendanceAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id }, include: { classTeacherAssignment: true } });
  if (!teacher) return;
  const classLevel = String(formData.get("classLevel") || "");
  if (!classLevel || (!teacher.isHeadTeacher && teacher.classTeacherAssignment?.classLevel !== classLevel)) return;

  const learnerIds = Array.from(new Set(formData.getAll("learnerIds").map(String)));
  if (!learnerIds.length) return;
  const learners = await prisma.learnerProfile.findMany({
    where: {
      id: { in: learnerIds }, classLevel, status: "ACTIVE",
      ...(teacher.isHeadTeacher ? {} : teacher.classTeacherAssignment?.stream ? { stream: teacher.classTeacherAssignment.stream } : {}),
    },
    select: { id: true, firstName: true, lastName: true },
  });
  if (learners.length !== learnerIds.length) return;

  const now = new Date();
  const dateKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kampala", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const attendanceDate = new Date(dateKey + "T00:00:00.000Z");
  const previous = await prisma.attendance.findMany({ where: { learnerId: { in: learnerIds }, date: attendanceDate }, select: { learnerId: true, status: true } });
  const previousStatus = new Map(previous.map((item) => [item.learnerId, item.status]));
  const requestedStatuses = new Map(learners.map(({ id }) => {
    const requested = String(formData.get(`status_${id}`) || "PRESENT");
    return [id, ["PRESENT", "ABSENT", "LATE"].includes(requested) ? requested : "PRESENT"] as const;
  }));

  await prisma.$transaction(learners.map(({ id }) => {
    const status = requestedStatuses.get(id) || "PRESENT";
    return prisma.attendance.upsert({
      where: { learnerId_date: { learnerId: id, date: attendanceDate } },
      update: { status, teacherId: teacher.id },
      create: { learnerId: id, date: attendanceDate, status, teacherId: teacher.id },
    });
  }));

  const dateLabel = new Date(dateKey + "T12:00:00.000Z").toLocaleDateString("en-GB", { timeZone: "Africa/Kampala", day: "numeric", month: "short", year: "numeric" });
  await Promise.all(learners.map((learner) => {
    const status = requestedStatuses.get(learner.id) || "PRESENT";
    if (previousStatus.get(learner.id) === status) return Promise.resolve();
    return sendNotificationToGuardians(learner.id, "Class attendance recorded", `${learner.firstName} ${learner.lastName} (${classLevel}) was marked ${status.toLowerCase()} for ${dateLabel}.`);
  }));

  const classLearners = await prisma.learnerProfile.findMany({ where: { classLevel, status: "ACTIVE", ...(teacher.classTeacherAssignment?.stream ? { stream: teacher.classTeacherAssignment.stream } : {}) }, select: { id: true } });
  const records = classLearners.length ? await prisma.attendance.findMany({
    where: { learnerId: { in: classLearners.map((item) => item.id) }, date: attendanceDate },
    select: { status: true },
  }) : [];
  const present = records.filter((item) => item.status === "PRESENT" || item.status === "LATE").length;
  const absent = records.filter((item) => item.status === "ABSENT").length;
  await sendDailyClassSummaryToAdmins(`${classLevel} attendance summary`, `${classLevel}: ${present} present, ${absent} absent out of ${classLearners.length} active learners.`);

  revalidatePath("/teacher");
}