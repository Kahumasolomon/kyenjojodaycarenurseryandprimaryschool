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

      <div className="bg-white rounded border border-gray-200 overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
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
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                    {log.createdAt.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-800">{actor?.name || "Unknown"}</p>
                    <p className="text-xs text-gray-500">{actor?.role}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                      log.action.includes("DELETE") ? "bg-red-100 text-red-800" : 
                      log.action.includes("RESET") ? "bg-yellow-100 text-yellow-800" : 
                      "bg-blue-100 text-blue-800"
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {log.details}
                  </td>
                </tr>
              );
            })}
            {logs.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No audit logs recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}