import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { AuditLogControls } from "./AuditLogControls";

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
  const users = await prisma.user.findMany({ select: { id: true, name: true, role: true } });
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  return (
    <main className="mx-auto max-w-5xl space-y-4 px-3 pb-8 sm:px-5">
      <header className="space-y-1">
        <h1 className="font-serif text-2xl font-bold text-primary">System Audit Log</h1>
        <p className="text-sm text-gray-600">Review important activity across the school system.</p>
      </header>

      <AuditLogControls initialQuery={query} />

      <section className="rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-900">Recent activity</h2>
          <span className="text-xs text-gray-500">Latest 100 matching entries</span>
        </div>
        <div className="divide-y divide-gray-100">
          {logs.map((log) => {
            const actor = userMap[log.userId];
            const highlighted = log.id === highlightedId;
            return (
              <article id={log.id} key={log.id} className={`scroll-mt-4 px-4 py-3 ${highlighted ? "bg-indigo-50 ring-2 ring-inset ring-indigo-200" : "hover:bg-gray-50"}`}>
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{actor?.name || "Unknown user"}</p>
                    <p className="text-xs text-gray-500">{actor?.role || "Unknown role"} · {log.createdAt.toLocaleString()}</p>
                  </div>
                  <span className="max-w-full break-words rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">{log.action}</span>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-medium text-primary">View recorded details</summary>
                  <div className="mt-2 rounded-lg bg-gray-50 p-3">
                    <p className="whitespace-pre-wrap break-words text-sm leading-5 text-gray-700">{log.details}</p>
                    <p className="mt-2 break-all text-[10px] text-gray-400">Entry ID: {log.id}</p>
                  </div>
                </details>
              </article>
            );
          })}
          {logs.length === 0 && <p className="px-4 py-10 text-center text-sm text-gray-500">No matching audit entries. Try another search.</p>}
        </div>
      </section>
    </main>
  );
}
