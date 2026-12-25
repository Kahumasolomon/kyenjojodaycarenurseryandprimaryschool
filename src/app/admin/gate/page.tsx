import { requireGateAccess } from "@/lib/session";
import { prisma } from "@/lib/db";
import GateScannerClient from "@/components/admin/GateScannerClient";

export const dynamic = "force-dynamic";

export default async function GateScannerPage() {
  await requireGateAccess();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const recentLogs = await prisma.gateLog.findMany({
    where: { timestamp: { gte: today } },
    select: { id: true, type: true, timestamp: true },
    orderBy: { timestamp: "desc" },
    take: 8
  });

  return (
    <main className="mx-auto w-full max-w-xl space-y-5 px-3 pb-6 sm:px-4">
      <header className="text-center">
        <h1 className="break-words text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Gate Scanner</h1>
        <p className="mt-1 text-sm text-gray-600">Record learner arrivals and departures securely.</p>
      </header>

      <GateScannerClient />

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-800">Today’s activity</h2>
          <span className="text-xs text-gray-500">{recentLogs.length} recent {recentLogs.length === 1 ? "record" : "records"}</span>
        </div>
        {recentLogs.length === 0 ? (
          <p className="px-4 py-5 text-sm text-gray-500">No gate activity recorded today.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {recentLogs.map(log => (
              <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="font-medium text-gray-700">{log.type === "ARRIVAL" ? "Arrival recorded" : "Departure recorded"}</span>
                <time className="text-xs tabular-nums text-gray-500">{log.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-center text-xs text-gray-500">Learner details are kept private on this scanning screen.</p>
    </main>
  );
}
