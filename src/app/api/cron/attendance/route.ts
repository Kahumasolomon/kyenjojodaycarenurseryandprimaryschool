import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendNotificationToGuardians, sendDailyClassSummaryToAdmins } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function kampalaParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kampala", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) };
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Cron authentication is not configured." }, { status: 500 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const now = new Date();
  const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const cleanup = await prisma.notification.deleteMany({
    where: { createdAt: { lte: cutoff }, title: { contains: "attendance", mode: "insensitive" } },
  });

  const local = kampalaParts(now);
  if (local.hour !== 12) return NextResponse.json({ localDate: local.date, localHour: local.hour, expiredAttendanceNotifications: cleanup.count, attendanceMarked: false });

  const attendanceDate = new Date(local.date + "T00:00:00.000Z");
  const learners = await prisma.learnerProfile.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, firstName: true, lastName: true, classLevel: true, stream: true },
    orderBy: [{ classLevel: "asc" }, { stream: "asc" }],
  });
  const [existing, assignments, headTeacher] = await Promise.all([
    prisma.attendance.findMany({ where: { date: attendanceDate }, select: { learnerId: true, status: true } }),
    prisma.classTeacherAssignment.findMany({ include: { teacher: { select: { id: true } } } }),
    prisma.teacherProfile.findFirst({ where: { isHeadTeacher: true }, select: { id: true } }),
  ]);
  const recorded = new Set(existing.map((item) => item.learnerId));
  const teacherByClass = new Map(assignments.map((item) => [item.classLevel, item.teacherId]));
  const newlyAbsent: typeof learners = [];
  const skippedClasses = new Set<string>();

  for (const learner of learners) {
    if (recorded.has(learner.id)) continue;
    const teacherId = teacherByClass.get(learner.classLevel) ?? headTeacher?.id;
    if (!teacherId) { skippedClasses.add(learner.classLevel); continue; }
    try {
      await prisma.attendance.create({
        data: { learnerId: learner.id, date: attendanceDate, status: "ABSENT", teacherId },
      });
      newlyAbsent.push(learner);
      recorded.add(learner.id);
    } catch (error) {
      console.error("Automatic noon absence record failed", learner.id, error);
    }
  }

  await Promise.all(newlyAbsent.map((learner) =>
    sendNotificationToGuardians(
      learner.id,
      "Attendance alert",
      `${learner.firstName} ${learner.lastName} (${learner.classLevel}) has not been recorded present at school by 12:00 noon. The learner is marked absent.`
    )
  ));

  const classNames = Array.from(new Set(learners.map((learner) => learner.classLevel)));
  const summaries = await Promise.all(classNames.map(async (classLevel) => {
    const members = learners.filter((learner) => learner.classLevel === classLevel);
    const rows = members.length ? await prisma.attendance.findMany({
      where: { learnerId: { in: members.map((learner) => learner.id) }, date: attendanceDate },
      select: { status: true },
    }) : [];
    const present = rows.filter((row) => row.status === "PRESENT" || row.status === "LATE").length;
    const absent = members.length - present;
    await sendDailyClassSummaryToAdmins(`${classLevel} attendance summary`, `${classLevel}: ${present} present, ${absent} absent out of ${members.length} active learners.`);
    return { classLevel, present, absent, total: members.length };
  }));

  return NextResponse.json({
    localDate: local.date, localHour: local.hour, attendanceMarked: true,
    automaticallyMarkedAbsent: newlyAbsent.length, skippedClasses: Array.from(skippedClasses), summaries,
    expiredAttendanceNotifications: cleanup.count,
  });
}