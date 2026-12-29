import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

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
  return { dateKey, hour: Number(get("hour")), start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Cron authentication is not configured." }, { status: 500 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const local = kampalaDay(new Date());
  if (local.hour !== 12) {
    return NextResponse.json({ localDate: local.dateKey, localHour: local.hour, action: "outside_noon_window" });
  }

  const learners = await prisma.learnerProfile.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, firstName: true, lastName: true, classLevel: true },
    orderBy: [{ classLevel: "asc" }, { firstName: "asc" }],
  });
  const arrivals = await prisma.gateLog.findMany({
    where: { type: "ARRIVAL", timestamp: { gte: local.start, lt: local.end } },
    select: { learnerId: true },
  });
  const arrivedIds = new Set(arrivals.map((item) => item.learnerId));
  const notYetArrived = learners.filter((learner) => !arrivedIds.has(learner.id));
  let notificationsCreated = 0;

  for (const learner of notYetArrived) {
    const guardians = await prisma.learnerGuardian.findMany({
      where: { learnerId: learner.id },
      include: { guardian: { select: { userId: true } } },
    });
    const marker = `arrival-check-${local.dateKey}-${learner.id}`;
    const message = `Our school records show that ${learner.firstName} ${learner.lastName} (${learner.classLevel}) has not yet been scanned as having arrived today. Your child may be delayed or experiencing difficulties on the way. Kindly confirm their whereabouts and contact the school if you need assistance. This is an early safety check-in, not a final absence decision.`;
    for (const item of guardians) {
      const userId = item.guardian.userId;
      if (!userId) continue;
      const link = `/parent?arrivalCheck=${encodeURIComponent(local.dateKey)}#learner-${learner.id}&${marker}`;
      const existing = await prisma.notification.findFirst({
        where: { userId, title: "Arrival safety check-in", link: { contains: marker } },
        select: { id: true },
      });
      if (existing) continue;
      await prisma.notification.create({
        data: { userId, title: "Arrival safety check-in", message, link },
      });
      notificationsCreated += 1;
    }
  }

  return NextResponse.json({
    localDate: local.dateKey,
    localTime: "12:00",
    action: "parent_safety_check_in",
    learnersWithoutArrivalScan: notYetArrived.length,
    notificationsCreated,
    attendanceFinalized: false,
  });
}
