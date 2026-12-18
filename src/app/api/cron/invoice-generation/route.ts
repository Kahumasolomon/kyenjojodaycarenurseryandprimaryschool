import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateTermInvoices } from "@/lib/finance/invoice-generation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function kampalaDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kampala",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Cron authentication is not configured." }, { status: 500 });
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const today = kampalaDate(new Date());
  const pending = await prisma.termInvoiceSchedule.findMany({
    where: { enabled: true, generatedAt: null },
    include: { academicYear: { select: { id: true } } },
    orderBy: { invoiceDate: "asc" },
  });
  const due = pending.filter((schedule) => kampalaDate(schedule.invoiceDate) <= today);
  const results = [];

  for (const schedule of due) {
    try {
      const result = await generateTermInvoices({
        academicYearId: schedule.academicYearId,
        term: schedule.term,
        source: "SCHEDULED",
      });
      await prisma.termInvoiceSchedule.updateMany({
        where: { id: schedule.id, generatedAt: null },
        data: { generatedAt: new Date() },
      });
      results.push({ scheduleId: schedule.id, term: schedule.term, ...result });
    } catch (error) {
      console.error("Scheduled invoice generation failed", schedule.id, error);
      results.push({ scheduleId: schedule.id, term: schedule.term, error: "Generation failed; it remains pending for retry." });
    }
  }

  const failures = results.filter((result) => "error" in result).length;
  return NextResponse.json({
    date: today,
    dueSchedules: due.length,
    completed: results.length - failures,
    failed: failures,
    results,
  }, { status: failures ? 500 : 200 });
}
