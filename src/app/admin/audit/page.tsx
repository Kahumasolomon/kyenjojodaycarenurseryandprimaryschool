import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AuditLogPage() {
  await requireAdmin();
  
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100, // Show last 100 actions
  });

  // We need to fetch the users to map the userId to their name
  const users = await prisma.user.findMany({ select: { id: true, name: true, email: true, role: true } });
  const userMap = Object.fromEntries(users.map(u => [u.id, u]));

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="font-serif text-2xl font-bold text-primary">System Audit Log</h1>
        <p className="text-sm text-gray-600">A secure history of sensitive actions performed in the system.</p>
      </div>

      <div className="space-y-2 sm:hidden">
        {logs.map(log => {
          const actor = userMap[log.userId];
          return (
            <article key={log.id} className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-gray-900">{actor?.name || "Unknown"}</p>
                  <p className="text-xs text-gray-500">{actor?.role || "Unknown role"} · {log.createdAt.toLocaleString()}</p>
                </div>
                <span className={`max-w-full break-words rounded px-2 py-1 text-[10px] font-bold ${
                  log.action.includes("DELETE") ? "bg-red-100 text-red-800" :
                  log.action.includes("RESET") ? "bg-yellow-100 text-yellow-800" :
                  "bg-blue-100 text-blue-800"
                }`}>
                  {log.action}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-2.5 text-xs leading-5 text-gray-700">{log.details}</p>
            </article>
          );
        })}
        {logs.length === 0 && <p className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">No audit logs recorded yet.</p>}
      </div>

      <div className="hidden overflow-hidden rounded border border-gray-200 bg-white shadow-sm sm:block">
        <div className="overflow-x-auto overscroll-x-contain">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
            <tr>
              <th className="px-4 py-3">Date & Time</th>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {logs.map(log => {
              const actor = userMap[log.userId];
              return (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{log.createdAt.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-800">{actor?.name || "Unknown"}</p>
                    <p className="text-xs text-gray-500">{actor?.role}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded px-2 py-1 text-xs font-bold ${
                      log.action.includes("DELETE") ? "bg-red-100 text-red-800" :
                      log.action.includes("RESET") ? "bg-yellow-100 text-yellow-800" :
                      "bg-blue-100 text-blue-800"
                    }`}>{log.action}</span>
                  </td>
                  <td className="break-words px-4 py-3 text-gray-700">{log.details}</td>
                </tr>
              );
            })}
            {logs.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No audit logs recorded yet.</td></tr>}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}