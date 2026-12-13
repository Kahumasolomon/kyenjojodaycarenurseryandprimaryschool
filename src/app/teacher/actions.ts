"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";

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
    select: { id: true },
  });
  if (learners.length !== learnerIds.length) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  await prisma.$transaction(
    learners.map(({ id: learnerId }) => {
      const requestedStatus = String(formData.get(`status_${learnerId}`) || "PRESENT");
      const status = ["PRESENT", "ABSENT", "LATE"].includes(requestedStatus) ? requestedStatus : "PRESENT";
      return prisma.attendance.upsert({
        where: { learnerId_date: { learnerId, date: today } },
        update: { status, teacherId: teacher.id },
        create: { learnerId, date: today, status, teacherId: teacher.id },
      });
    })
  );

  revalidatePath("/teacher");
}
