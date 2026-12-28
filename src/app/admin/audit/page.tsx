import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { clearEligibleOldAuditLogsAction } from "./actions";

export const dynamic = "force-dynamic";

type AuditSearchParams = { q?: string; highlight?: string };

export default async function AuditLogPage({ searchParams }: { searchParams?: AuditSearchParams }) {
  await requireAdmin();
  const query = (searchParams?.q || "").trim().slice(0, 120);
  const highlightedId = searchParams?.highlight || "";
  const where = query ? {
    OR: [
      { action: { contains: query, mode: "insensitive" as const } },
      { details: { contains: query, mode: "insensitive" as const } },
    ],
  } : undefined;
  const logs = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const users = await prisma.user.findMany({ select: { id: true, name: true, email: true, role: true } });
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  return (
    <main className="mx-auto max-w-6xl space-y-5">
      <header>
        <h1 className="font-serif text-2xl font-bold text-primary">System Audit Log</h1>
        <p className="mt-1 text-sm text-gray-600">A record of actions performed in the school system. Entries are retained independently of notifications.</p>
      </header>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <form method="GET" className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="audit-search" className="sr-only">Search audit entries</label>
          <input id="audit-search" name="q" defaultValue={query} placeholder="Search action or recorded details" className="min-h-10 min-w-0 flex-1 rounded-lg border border-gray-300 px-3 text-sm" />
          <button className="min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-white">Search</button>
          {query && <Link href="/admin/audit" className="inline-flex min-h-10 items-center justify-center rounded-lg border px-4 text-sm">Clear search</Link>}
        </form>
        <p className="mt-2 text-xs text-gray-500">Showing up to 100 newest matching entries.</p>
      </section>

      <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <h2 className="text-sm font-bold text-gray-900">Clear eligible old entries</h2>
        <p className="mt-1 text-sm text-gray-700">Only entries older than two years that are not marked as security, account, permission, payment, fee, learner, mark, attendance, or progression activity are eligible. Essential accountability records are retained.</p>
        <form action={clearEligibleOldAuditLogsAction} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="min-w-0 flex-1 text-xs font-semibold text-gray-700">
            Type CLEAR_OLD_AUDIT_LOGS to confirm
            <input name="confirmation" required autoComplete="off" className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm font-normal" />
          </label>
          <button className="min-h-10 rounded-lg border border-amber-400 bg-white px-4 text-sm font-semibold text-amber-900">Clear eligible entries</button>
        </form>
      </section>

      <section className="space-y-2 sm:hidden">
        {logs.map((log) => {
          const actor = userMap[log.userId];
          const highlighted = log.id === highlightedId;
          return (
            <article id={log.id} key={log.id} className={`scroll-mt-4 rounded-xl border p-3 shadow-sm ${highlighted ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200" : "border-gray-200 bg-white"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-gray-900">{actor?.name || "Unknown user"}</p>
                  <p className="text-xs text-gray-500">{actor?.role || "Unknown role"} · {log.createdAt.toLocaleString()}</p>
                </div>
                <span className="max-w-full break-words rounded bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-800">{log.action}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-2.5 text-xs leading-5 text-gray-700">{log.details}</p>
              <p className="mt-2 break-all text-[10px] text-gray-400">Entry ID: {log.id}</p>
            </article>
          );
        })}
        {logs.length === 0 && <p className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">No matching audit entries.</p>}
      </section>

      <section className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b bg-gray-50 text-xs uppercase text-gray-600">
              <tr><th className="px-4 py-3">Date &amp; time</th><th className="px-4 py-3">User</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Recorded details</th><th className="px-4 py-3">Entry ID</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {logs.map((log) => {
                const actor = userMap[log.userId];
                const highlighted = log.id === highlightedId;
                return (
                  <tr id={log.id} key={log.id} className={highlighted ? "scroll-mt-4 bg-indigo-50 ring-2 ring-inset ring-indigo-200" : "hover:bg-gray-50"}>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{log.createdAt.toLocaleString()}</td>
                    <td className="px-4 py-3"><p className="font-semibold text-gray-800">{actor?.name || "Unknown user"}</p><p className="text-xs text-gray-500">{actor?.role || "Unknown role"}</p></td>
                    <td className="px-4 py-3"><span className="rounded bg-slate-100 px-2 py-1 text-xs font-bold text-slate-800">{log.action}</span></td>
                    <td className="break-words px-4 py-3 text-gray-700">{log.details}</td>
                    <td className="break-all px-4 py-3 text-[10px] text-gray-400">{log.id}</td>
                  </tr>
                );
              })}
              {logs.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No matching audit entries.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
