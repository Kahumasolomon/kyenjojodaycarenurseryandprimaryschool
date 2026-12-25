import { requireGateAccess } from "@/lib/session";
import { prisma } from "@/lib/db";
import GateScannerClient from "@/components/admin/GateScannerClient";
import { school } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function GatekeeperHome() {
  const user = await requireGateAccess();
  const recentLogs = await prisma.gateLog.findMany({
    take: 8,
    orderBy: { timestamp: "desc" },
    select: { id: true, type: true, timestamp: true },
  });

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <img src="/logo.png" alt="School logo" className="h-10 w-auto shrink-0 object-contain" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{school.name}</p>
              <p className="text-xs text-slate-500">Gatekeeper portal · {school.motto}</p>
            </div>
          </div>
          <form action="/admin/logout" method="post">
            <button type="submit" className="min-h-10 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">Sign out</button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-5 px-3 py-5 sm:px-6 sm:py-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Gate duty</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Welcome, {user.name}</h1>
          <p className="mt-1 text-sm text-slate-600">Record learner arrivals and departures.</p>
        </div>

        <GateScannerClient />

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="text-sm font-bold text-slate-900">Recent gate activity</h2>
            <span className="text-xs text-slate-500">Latest 8 records</span>
          </div>
          {recentLogs.length === 0 ? (
            <p className="px-4 py-5 text-sm text-slate-500">No gate activity has been recorded yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentLogs.map(log => (
                <li key={log.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm font-semibold text-slate-700">{log.type === "ARRIVAL" ? "Arrival recorded" : "Departure recorded"}</span>
                  <time className="shrink-0 text-xs tabular-nums text-slate-500">{log.timestamp.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kampala" })}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
        <p className="text-center text-xs text-slate-500">Gate scanning does not change teacher class or lesson attendance.</p>
      </div>
    </main>
  );
}
