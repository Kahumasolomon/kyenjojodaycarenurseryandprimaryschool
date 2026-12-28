import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { AuditLogControls } from "./AuditLogControls";

export const dynamic = "force-dynamic";

function formatUgandaTime(date: Date) {
  return new Intl.DateTimeFormat("en-UG", {
    timeZone: "Africa/Kampala",
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}

export default async function AuditLogPage() {
  await requireAdmin();

  const [totalEntries, latestEntry] = await Promise.all([
    prisma.auditLog.count(),
    prisma.auditLog.findFirst({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { createdAt: true, action: true },
    }),
  ]);

  return (
    <main className="mx-auto max-w-4xl space-y-4 px-3 pb-8 sm:px-5">
      <header className="space-y-1">
        <h1 className="font-serif text-2xl font-bold text-primary">System Audit Log</h1>
        <p className="text-sm text-gray-600">The system continues recording activity in the database. Download a current text snapshot whenever you need a copy.</p>
      </header>

      <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Recorded audit entries</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-gray-900">{totalEntries.toLocaleString("en-UG")}</p>
            <p className="mt-2 text-xs text-gray-500">
              {latestEntry ? `Latest activity: ${formatUgandaTime(latestEntry.createdAt)} · ${latestEntry.action}` : "No audit activity has been recorded yet."}
            </p>
          </div>
          <a
            href="/admin/audit/download"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3" />
            </svg>
            Download system audit log (.txt)
          </a>
        </div>
      </section>

      <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-5 text-blue-950">
        Each download is generated directly from the latest database records and includes user names, roles, actions, recorded details, and timestamps in Uganda time. The file is a snapshot: download it again later to include newer activity. Downloading does not change or delete audit records.
      </div>

      <AuditLogControls initialQuery="" initialFrom="" initialTo="" />
    </main>
  );
}
