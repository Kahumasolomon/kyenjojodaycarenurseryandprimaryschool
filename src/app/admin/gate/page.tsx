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
    include: { learner: true },
    orderBy: { timestamp: "desc" },
    take: 10
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-primary text-center">Gate Security Scanner</h1>
        <p className="text-center text-gray-600 mt-1">Use your phone's camera or enter an ID manually.</p>
      </div>

      {/* This is the new client component */}
      <GateScannerClient />

      {/* Recent Activity Log */}
      <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
        <div className="bg-gray-50 px-4 py-2 font-semibold text-sm border-b">Today's Gate Activity</div>
        {recentLogs.length === 0 ? (
          <p className="p-4 text-sm text-gray-500">No gate activity recorded today.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {recentLogs.map(log => (
              <li key={log.id} className="p-3 flex justify-between items-center text-sm">
                <div>
                  <span className="font-bold text-primary">{log.learner.firstName} {log.learner.lastName}</span>
                  <span className="text-gray-500 text-xs ml-2">({log.learner.admissionNo})</span>
                </div>
                <div className="text-right">
                  <span className={`inline-block px-2 py-1 rounded text-xs font-bold ${log.type === 'ARRIVAL' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {log.type}
                  </span>
                  <span className="text-xs text-gray-500 ml-2">{log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}