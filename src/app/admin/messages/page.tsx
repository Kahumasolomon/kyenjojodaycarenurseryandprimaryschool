import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { resolveComplaintAction } from "./actions";
import MessagesInboxPage from "@/app/messages/page";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  await requireAdmin();

  const complaints = await prisma.complaint.findMany({
    include: { parent: true, recipient: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inbox & Complaints</h1>
          <p className="mt-1 text-sm text-slate-500">Manage parent complaints here. All school conversations use the shared messaging inbox.</p>
        </div>
        <Link href="/messages" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700">
          Open school messages
        </Link>
      </div>

      <section aria-label="School messaging inbox" className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:p-4">
        <MessagesInboxPage />
      </section>

      <section id="complaints" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
          <h2 className="text-lg font-semibold text-slate-900">Parent complaint tickets</h2>
          <p className="mt-1 text-xs text-slate-500">Review and resolve concerns submitted through the Parent Portal.</p>
        </div>
        {complaints.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No complaints have been lodged.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {complaints.map((complaint) => {
              const hoursOpen = (Date.now() - complaint.createdAt.getTime()) / (1000 * 60 * 60);
              const escalated = complaint.status === "OPEN" && hoursOpen > 72;
              return (
                <article key={complaint.id} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">{complaint.ticketNo}</p>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${complaint.status === "RESOLVED" ? "bg-emerald-50 text-emerald-700" : escalated ? "bg-rose-100 text-rose-700" : "bg-amber-50 text-amber-700"}`}>
                      {complaint.status === "RESOLVED" ? "RESOLVED" : escalated ? "ESCALATED · 72H+" : "OPEN"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">From {complaint.parent.name}{complaint.recipient ? ` · Sent to ${complaint.recipient.name}` : ""} · {complaint.createdAt.toLocaleString()}</p>
                  <h3 className="mt-3 text-sm font-semibold text-slate-800">{complaint.subject}</h3>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{complaint.description}</p>{complaint.conversationId && <Link href={`/messages/${complaint.conversationId}`} className="mt-3 inline-flex min-h-9 items-center rounded-lg border border-indigo-200 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">Open conversation</Link>}
                  {complaint.status === "OPEN" && (
                    <form action={resolveComplaintAction} className="mt-3">
                      <input type="hidden" name="id" value={complaint.id} />
                      <button className="min-h-10 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-700">Mark as resolved</button>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
