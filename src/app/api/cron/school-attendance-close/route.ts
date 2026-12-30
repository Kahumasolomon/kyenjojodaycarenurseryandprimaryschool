import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendDailyClassSummaryToAdmins } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function kampalaDay(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kampala", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const dateKey = `${get("year")}-${get("month")}-${get("day")}`;
  const start = new Date(Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day"))) - 3 * 60 * 60 * 1000);
  return {
    dateKey,
    hour: Number(get("hour")),
    start,
    end: new Date(start.getTime() + 24 * 60 * 60 * 1000),
    attendanceDate: new Date(dateKey + "T00:00:00.000Z"),
  };
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Cron authentication is not configured." }, { status: 500 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const local = kampalaDay(new Date());
  if (local.hour !== 20) {
    return NextResponse.json({ localDate: local.dateKey, localHour: local.hour, action: "outside_arrival_close_window" });
  }

  const learners = await prisma.learnerProfile.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, classLevel: true },
    orderBy: [{ classLevel: "asc" }],
  });
  const arrivals = await prisma.gateLog.findMany({
    where: { type: "ARRIVAL", timestamp: { gte: local.start, lt: local.end } },
    select: { learnerId: true },
  });
  const arrivedIds = new Set(arrivals.map((item) => item.learnerId));
  const existing = await prisma.schoolAttendance.findMany({
    where: { date: local.attendanceDate },
    select: { learnerId: true, source: true },
  });
  const sourceByLearner = new Map(existing.map((item) => [item.learnerId, item.source]));
  let markedPresent = 0;
  let markedAbsent = 0;
  let preservedManual = 0;

  for (const learner of learners) {
    if (sourceByLearner.get(learner.id) === "MANUAL") {
      preservedManual += 1;
      continue;
    }
    const present = arrivedIds.has(learner.id);
    await prisma.schoolAttendance.upsert({
      where: { learnerId_date: { learnerId: learner.id, date: local.attendanceDate } },
      update: { status: present ? "PRESENT" : "ABSENT", source: present ? "GATE" : "AUTO_CLOSE" },
      create: { learnerId: learner.id, date: local.attendanceDate, status: present ? "PRESENT" : "ABSENT", source: present ? "GATE" : "AUTO_CLOSE" },
    });
    if (present) markedPresent += 1;
    else markedAbsent += 1;
  }

  const classes = Array.from(new Set(learners.map((learner) => learner.classLevel)));
  const summaries = await Promise.all(classes.map(async (classLevel) => {
    const members = learners.filter((learner) => learner.classLevel === classLevel);
    const rows = members.length ? await prisma.schoolAttendance.findMany({
      where: { learnerId: { in: members.map((learner) => learner.id) }, date: local.attendanceDate },
      select: { status: true },
    }) : [];
    const present = rows.filter((row) => row.status === "PRESENT" || row.status === "LATE").length;
    const absent = rows.filter((row) => row.status === "ABSENT").length;
    await sendDailyClassSummaryToAdmins(
      `${classLevel} school attendance summary`,
      `${classLevel}: ${present} present, ${absent} absent out of ${members.length} active learners.`,
    );
    return { classLevel, present, absent, total: members.length };
  }));

  return NextResponse.json({
    localDate: local.dateKey,
    localTime: "20:00",
    action: "close_school_arrival_window",
    markedPresent,
    markedAbsent,
    preservedManual,
    summaries,
  });
}
