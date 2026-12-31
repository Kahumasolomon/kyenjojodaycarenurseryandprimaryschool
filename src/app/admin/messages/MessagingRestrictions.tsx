import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { formatUgandaDateTime } from "@/lib/date-time";
import { liftUserMessagingRestrictionAction, restrictUserMessagingAction } from "./actions";

type RestrictionDetails = { targetId?: string; targetName?: string; reason?: string; expiresAt?: string | null };

export default async function MessagingRestrictions() {
  const currentUser = await getCurrentUser();
  const [users, rows] = await Promise.all([
    prisma.user.findMany({
      where: { status: "ACTIVE", id: { not: currentUser?.id ?? "" } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, role: true },
    }),
    prisma.auditLog.findMany({
      where: { action: { in: ["ADMIN_MESSAGING_RESTRICTED", "ADMIN_MESSAGING_RESTRICTION_LIFTED"] } },
      orderBy: { createdAt: "desc" },
      take: 500,
      select: { action: true, details: true, createdAt: true },
    }),
  ]);

  const latestByTarget = new Map<string, { action: string; details: RestrictionDetails; createdAt: Date }>();
  for (const row of rows) {
    try {
      const details = JSON.parse(row.details) as RestrictionDetails;
      if (details.targetId && !latestByTarget.has(details.targetId)) {
        latestByTarget.set(details.targetId, { action: row.action, details, createdAt: row.createdAt });
      }
    } catch { /* Ignore unrelated or malformed historical audit details. */ }
  }
  const now = Date.now();
  const active = [...latestByTarget.entries()]
    .filter(([, row]) => row.action === "ADMIN_MESSAGING_RESTRICTED" && (!row.details.expiresAt || new Date(row.details.expiresAt).getTime() > now))
    .map(([targetId, row]) => ({ targetId, ...row }))
    .sort((a, b) => a.details.targetName?.localeCompare(b.details.targetName ?? "") ?? 0);

  return (
    <section className="mb-5 rounded-2xl border border-amber-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Messaging restrictions</h2>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-600">Admin can restrict any active account from sending private or group messages. Existing conversations and message history are preserved. Restrictions are recorded in the audit log.</p>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{active.length} active</span>
      </div>
      <form action={restrictUserMessagingAction} className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
        <label className="text-xs font-semibold text-slate-700">User account
          <select name="targetId" required defaultValue="" className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
            <option value="" disabled>Select an account</option>
            {users.map((user) => <option key={user.id} value={user.id}>{user.name} — {user.role.replaceAll("_", " ")}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-700">Duration
          <select name="durationMinutes" defaultValue="60" className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
            <option value="15">15 minutes</option><option value="60">1 hour</option><option value="1440">24 hours</option><option value="10080">7 days</option><option value="0">Until Admin lifts it</option>
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Reason
          <textarea name="reason" required maxLength={300} rows={2} placeholder="Record the reason for this restriction." className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
        </label>
        <div className="sm:col-span-2"><button type="submit" className="min-h-10 rounded-lg bg-amber-700 px-4 text-xs font-semibold text-white hover:bg-amber-800">Apply messaging restriction</button></div>
      </form>
      {active.length > 0 ? <div className="mt-4 space-y-2">
        <h3 className="text-xs font-bold text-slate-800">Current restrictions</h3>
        {active.map((item) => <div key={item.targetId} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 px-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900">{item.details.targetName ?? users.find((u) => u.id === item.targetId)?.name ?? "Account"}</p>
            <p className="mt-0.5 text-xs text-slate-600">{item.details.reason ?? "No reason recorded"}</p>
            <p className="mt-1 text-[11px] text-amber-800">{item.details.expiresAt ? "Expires " + formatUgandaDateTime(new Date(item.details.expiresAt)) : "No automatic expiry — Admin lift required"}</p>
          </div>
          <form action={liftUserMessagingRestrictionAction}>
            <input type="hidden" name="targetId" value={item.targetId} />
            <button type="submit" className="min-h-9 rounded-lg border border-emerald-200 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-50">Lift restriction</button>
          </form>
        </div>)}
      </div> : <p className="mt-4 rounded-xl bg-slate-50 px-3 py-3 text-xs text-slate-600">There are no active Admin-wide messaging restrictions.</p>}
    </section>
  );
}
