import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { canMessageUser } from "@/lib/messaging";
import { ParentComplaintForm } from "@/components/parent/ParentForms";
import MessagesInboxPage from "@/app/messages/page";

export const dynamic = "force-dynamic";

export default async function ParentMessagesPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") redirect("/login");

  const possibleRecipients = await prisma.user.findMany({
    where: { status: "ACTIVE", role: { in: ["ADMIN", "TEACHER"] }, id: { not: user.id } },
    select: { id: true, name: true, role: true, teacherProfile: { select: { isHeadTeacher: true } } },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
  const complaintRecipients = (await Promise.all(possibleRecipients.map(async (recipient) =>
    await canMessageUser(user.id, recipient.id)
      ? { id: recipient.id, name: recipient.name, role: recipient.role, isHeadTeacher: recipient.teacherProfile?.isHeadTeacher ?? false }
      : null
  ))).filter((recipient): recipient is NonNullable<typeof recipient> => Boolean(recipient));

  const complaints = await prisma.complaint.findMany({
    where: { parentId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 sm:px-6 sm:py-7">
      <header className="rounded-2xl bg-gradient-to-r from-indigo-950 to-indigo-700 px-5 py-5 text-white sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-200">Parent Portal</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Communication Centre</h1>
        <p className="mt-1 max-w-2xl text-sm text-indigo-100">School announcements, private conversations and complaint follow-up together.</p>
        <Link href="/parent" className="mt-3 inline-flex min-h-9 items-center rounded-lg bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20">Back to Parent Dashboard</Link>
      </header>

      <section aria-label="Parent conversations" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <MessagesInboxPage />
      </section>

      <section id="complaints" className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900">Contact the school</h2>
            <p className="mt-1 text-sm text-slate-500">Send a concern directly to an authorised teacher or Admin. The message also creates a complaint record for follow-up.</p>
          </div>
          <ParentComplaintForm recipients={complaintRecipients} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">My complaints</h2>
              <p className="mt-1 text-sm text-slate-500">Track responses and open the related conversation.</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{complaints.length}</span>
          </div>
          <div className="space-y-2">
            {complaints.map((complaint) => (
              <article key={complaint.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-700">{complaint.ticketNo}</p>
                  <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${complaint.status === "OPEN" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>{complaint.status}</span>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-slate-900">{complaint.subject}</h3>
                <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">{complaint.description}</p>
                <p className="mt-2 text-[11px] text-slate-400">Submitted {complaint.createdAt.toLocaleDateString()}</p>
                {complaint.conversationId && (
                  <Link href={`/messages/${complaint.conversationId}`} className="mt-2 inline-flex min-h-9 items-center rounded-lg bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">Open conversation →</Link>
                )}
              </article>
            ))}
            {complaints.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">You have not submitted any complaints.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}
