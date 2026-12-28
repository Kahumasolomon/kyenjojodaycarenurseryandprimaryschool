import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { AuditLogControls } from "./AuditLogControls";

export const dynamic = "force-dynamic";

type AuditSearchParams = { q?: string; highlight?: string; from?: string; to?: string };

function validDate(value?: string) {
  if (!value || value.length !== 10 || value[4] !== "-" || value[7] !== "-") return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}port { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { AuditLogControls } from "./AuditLogControls";

export const dynamic = "force-dynamic";

type AuditSearchParams = { q?: string; highlight?: string; from?: string; to?: string };

function validDate(value?: string) {
  return Boolean(value && /^\\d{4}-\\d{2}-\\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)));
}

function kampalaDay(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kampala",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function dayHeading(date: Date) {
  return new Intl.DateTimeFormat("en-UG", {
    timeZone: "Africa/Kampala",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export default async function AuditLogPage({ searchParams }: { searchParams?: AuditSearchParams }) {
  await requireAdmin();
  const query = (searchParams?.q || "").trim().slice(0, 120);
  const highlightedId = searchParams?.highlight || "";
  const from = validDate(searchParams?.from) ? searchParams?.from : "";
  const to = validDate(searchParams?.to) ? searchParams?.to : "";

  const filters: Prisma.AuditLogWhereInput[] = [];
  if (query) {
    filters.push({
      OR: [
        { action: { contains: query, mode: "insensitive" as const } },
        { details: { contains: query, mode: "insensitive" as const } },
      ],
    });
  }
  const dateRange: { gte?: Date; lt?: Date } = {};
  if (from) dateRange.gte = new Date(`${from}T00:00:00+03:00`);
  if (to) {
    const end = new Date(`${to}T00:00:00+03:00`);
    end.setDate(end.getDate() + 1);
    dateRange.lt = end;
  }
  if (from || to) filters.push({ createdAt: dateRange });

  const logs = await prisma.auditLog.findMany({
    where: filters.length ? { AND: filters } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const users = await prisma.user.findMany({ select: { id: true, name: true, role: true } });
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));
  const groupedLogs = logs.reduce<Record<string, typeof logs>>((groups, log) => {
    const day = kampalaDay(log.createdAt);
    (groups[day] ||= []).push(log);
    return groups;
  }, {});

  return (
    <main className="mx-auto max-w-5xl space-y-4 px-3 pb-8 sm:px-5">
      <header className="space-y-1">
        <h1 className="font-serif text-2xl font-bold text-primary">System Audit Log</h1>
        <p className="text-sm text-gray-600">Review important activity across the school system, organised by calendar date.</p>
      </header>

      <AuditLogControls initialQuery={query} initialFrom={from} initialTo={to} />

      <section className="rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-900">Activity by date</h2>
          <span className="text-xs text-gray-500">{logs.length} {logs.length === 1 ? "entry" : "entries"} · latest 100 matching entries</span>
        </div>
        {logs.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-gray-500">No matching audit entries. Try another search or date range.</p>
        ) : (
          <div className="space-y-4 p-3 sm:p-4">
            {Object.entries(groupedLogs).map(([day, dayLogs]) => (
              <section key={day} className="overflow-hidden rounded-xl border border-gray-200">
                <div className="flex items-center justify-between gap-3 bg-slate-50 px-3 py-2.5 sm:px-4">
                  <h3 className="text-sm font-semibold text-gray-800">{dayHeading(dayLogs[0].createdAt)}</h3>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs text-gray-600">{dayLogs.length} {dayLogs.length === 1 ? "entry" : "entries"}</span>
                </div>
                <div className="divide-y divide-gray-100">
                  {dayLogs.map((log) => {
                    const actor = userMap[log.userId];
                    const highlighted = log.id === highlightedId;
                    return (
                      <article id={log.id} key={log.id} className={`scroll-mt-4 px-3 py-3 sm:px-4 ${highlighted ? "bg-indigo-50 ring-2 ring-inset ring-indigo-200" : "hover:bg-gray-50"}`}>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <p className="break-words text-sm font-semibold text-gray-900">{actor?.name || "Unknown user"}</p>
                            <p className="text-xs text-gray-500">{actor?.role || "Unknown role"} · {log.createdAt.toLocaleTimeString("en-UG", { timeZone: "Africa/Kampala", hour: "numeric", minute: "2-digit" })}</p>
                          </div>
                          <span className="w-fit max-w-full break-words rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">{log.action}</span>
                        </div>
                        <details className="mt-2">
                          <summary className="cursor-pointer py-1 text-xs font-medium text-primary">View recorded details</summary>
                          <div className="mt-2 rounded-lg bg-gray-50 p-3">
                            <p className="whitespace-pre-wrap break-words text-sm leading-5 text-gray-700">{log.details}</p>
                            <p className="mt-2 break-all text-[10px] text-gray-400">Entry ID: {log.id}</p>
                          </div>
                        </details>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
