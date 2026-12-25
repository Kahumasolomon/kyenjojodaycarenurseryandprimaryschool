import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const params = request.nextUrl.searchParams;
  const query = (params.get("q") || "").trim();
  const cls = params.get("class") || "";
  const sex = params.get("sex") || "";
  const fees = params.get("fees") || "";
  const att = params.get("att") || "";
  const status = params.get("status") || "ACTIVE";
  const date = params.get("date") || "";
  const year = params.get("year") || "";

  const targetDate = date ? new Date(date) : new Date();
  if (Number.isNaN(targetDate.getTime())) {
    return NextResponse.json({ error: "Invalid date." }, { status: 400 });
  }
  targetDate.setHours(0, 0, 0, 0);
  const nextDay = new Date(targetDate);
  nextDay.setDate(nextDay.getDate() + 1);

  const academicYears = await prisma.academicYear.findMany({ orderBy: { startDate: "desc" } });
  const currentYear = academicYears.find((item) => item.isCurrent) || academicYears[0];
  const selectedYear = year || currentYear?.name || new Date().getFullYear().toString();
  const isCurrentYear = !currentYear || selectedYear === currentYear.name;

  let learners: any[] = [];
  if (!isCurrentYear) {
    const yearRecord = await prisma.academicYear.findUnique({ where: { name: selectedYear } });
    if (yearRecord) {
      const enrollments = await prisma.enrollment.findMany({
        where: { academicYearId: yearRecord.id },
        include: {
          learner: {
            include: {
              invoices: { include: { payments: true } },
              attendances: { where: { date: { gte: targetDate, lt: nextDay } } },
              gateLogs: { where: { timestamp: { gte: targetDate, lt: nextDay } } },
            },
          },
        },
      });
      learners = enrollments.map((enrollment) => ({
        ...enrollment.learner,
        classLevel: enrollment.classLevel,
        stream: enrollment.stream,
        status: enrollment.status,
      }));
    }
  } else {
    const where: any = {};
    if (query) where.OR = [
      { firstName: { contains: query, mode: "insensitive" } },
      { middleName: { contains: query, mode: "insensitive" } },
      { lastName: { contains: query, mode: "insensitive" } },
      { admissionNo: { contains: query, mode: "insensitive" } },
    ];
    if (cls) where.classLevel = cls;
    if (sex) where.sex = sex;
    if (status && status !== "ALL") where.status = status;

    learners = await prisma.learnerProfile.findMany({
      where,
      include: {
        invoices: { include: { payments: true } },
        attendances: { where: { date: { gte: targetDate, lt: nextDay } } },
        gateLogs: { where: { timestamp: { gte: targetDate, lt: nextDay } } },
      },
      orderBy: { firstName: "asc" },
    });
  }

  if (fees === "cleared") {
    learners = learners.filter((learner) => {
      const billed = learner.invoices.reduce((sum: number, invoice: any) => sum + invoice.amount, 0);
      const paid = learner.invoices.reduce((sum: number, invoice: any) => sum + invoice.payments.reduce((paymentSum: number, payment: any) => paymentSum + payment.amount, 0), 0);
      return billed > 0 && billed <= paid;
    });
  } else if (fees === "owing") {
    learners = learners.filter((learner) => {
      const billed = learner.invoices.reduce((sum: number, invoice: any) => sum + invoice.amount, 0);
      const paid = learner.invoices.reduce((sum: number, invoice: any) => sum + invoice.payments.reduce((paymentSum: number, payment: any) => paymentSum + payment.amount, 0), 0);
      return billed > paid;
    });
  }

  if (att === "present") learners = learners.filter((learner) => learner.attendances?.some((item: any) => item.status === "PRESENT") || learner.gateLogs?.some((item: any) => item.type === "ARRIVAL"));
  if (att === "absent") learners = learners.filter((learner) => learner.attendances?.some((item: any) => item.status === "ABSENT"));
  if (att === "left") learners = learners.filter((learner) => learner.gateLogs?.some((item: any) => item.type === "DEPARTURE"));

  return NextResponse.json({ learners }, { headers: { "Cache-Control": "no-store" } });
}
