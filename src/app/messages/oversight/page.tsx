import type { Role } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { canOverseePrivateConversations } from "@/lib/messaging";
import MessagesNavigation from "../MessagesNavigation";
import OversightNotice from "../OversightNotice";
import { searchPrivateConversationOversightAction } from "../actions";

export const dynamic = "force-dynamic";
const eligibleRoles: Role[] = ["PARENT", "TEACHER", "BURSAR"];

function parseCriteria(details: string) {
  try {
    const value = JSON.parse(details);
    return {
      query: typeof value.query === "string" ? value.query : "",
      from: typeof value.from === "string" ? value.from : "",
      to: typeof value.to === "string" ? value.to : "",
      reason: typeof value.reason === "string" ? value.reason : "",
    };
  } catch {
    return { query: "", from: "", to: "", reason: "" };
  }
}

export default async function ConversationOversightPage({ searchParams }: { searchParams?: { auditId?: string; error?: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER" || user.role === "GATEKEEPER") redirect("/login");
  const canOversee = await canOverseePrivateConversations(user.id, user.role);
  if (!canOversee) redirect("/messages");

  const auditId = searchParams?.auditId || "";
  const audit = auditId ? await prisma.auditLog.findFirst({
    where: { id: auditId, userId: user.id, action: "PRIVATE_CONVERSATION_OVERSIGHT_SEARCH" },
    select: { id: true, details: true, createdAt: true },
  }) : null;
  const criteria = audit ? parseCriteria(audit.details) : null;
  const fromDate = criteria?.from ? new Date(criteria.from) : null;
  const toDate = criteria?.to ? new Date(criteria.to + "T23:59:59.999") : null;
  const messageRange = {
    ...(fromDate ? { gte: fromDate } : {}),
    ...(toDate ? { lte: toDate } : {}),
  };
  const where: any = {
    type: "DIRECT",
    members: { every: { user: { role: { in: eligibleRoles } } } },
  };
  if (criteria?.from || criteria?.to) where.messages = { some: { createdAt: messageRange } };
  if (criteria?.query) {
    where.AND = [{
      OR: [
        { members: { some: { user: { name: { contains: criteria.query, mode: "insensitive" } } } } },
        { messages: { some: { createdAt: messageRange, content: { contains: criteria.query, mode: "insensitive" } } } },
      ],
    }];
  }

  const conversations = audit ? await prisma.conversation.findMany({
    where,
    include: {
      members: { include: { user: { select: { id: true, name: true, role: true } } } },
      messages: { where: { createdAt: messageRange }, orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
      _count: { select: { messages: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  }) : [];
  const eligibleConversations = conversations.filter((conversation) =>
    conversation.members.length === 2 && conversation.members.every((member) => eligibleRoles.includes(member.user.role))
  );

  return (
    <main className="mx-auto min-h-[100dvh] w-full max-w-5xl space-y-4 bg-[#f8f7f4] px-3 py-4 sm:px-6 sm:py-6">
      <OversightNotice acknowledgedAt={user.oversightNoticeAcknowledgedAt} />
      <header className="flex items-center gap-3">
        <MessagesNavigation role={user.role as "ADMIN" | "TEACHER" | "PARENT" | "BURSAR" | "GATEKEEPER" | "OTHER_STAFF" | "SUB_ADMIN"} canOversee={canOversee} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Authorised school oversight</p>
          <h1 className="text-2xl font-bold text-slate-900">Private conversation oversight</h1>
        </div>
        <Link href="/messages" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">Messages</Link>
      </header>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-950">Read-only and audit-logged</p>
        <p className="mt-1 text-xs leading-5 text-amber-900">Only Admin and the Head Teacher can use this area. Each search and each conversation opened is written to the audit log with the reason. Messages cannot be edited or deleted here. Only private conversations between Parents, Teachers and the Bursar are eligible.</p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="font-bold text-slate-900">Search eligible conversations</h2>
        <form action={searchPrivateConversationOversightAction} className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="oversight-q" className="mb-1 block text-xs font-semibold text-slate-700">Participant name or message keyword</label>
            <input id="oversight-q" name="q" defaultValue={criteria?.query || ""} maxLength={120} className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm" placeholder="Search by participant or message text" />
          </div>
          <div>
            <label htmlFor="oversight-from" className="mb-1 block text-xs font-semibold text-slate-700">From date</label>
            <input id="oversight-from" name="from" type="date" defaultValue={criteria?.from || ""} className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="oversight-to" className="mb-1 block text-xs font-semibold text-slate-700">To date</label>
            <input id="oversight-to" name="to" type="date" defaultValue={criteria?.to || ""} className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="oversight-reason" className="mb-1 block text-xs font-semibold text-slate-700">Reason for access (required)</label>
            <textarea id="oversight-reason" name="reason" required minLength={5} maxLength={300} rows={2} defaultValue={criteria?.reason || ""} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" placeholder="Explain the legitimate school reason for this search." />
          </div>
          {searchParams?.error === "reason" && <p role="alert" className="text-xs font-semibold text-rose-700 sm:col-span-2">Enter a reason of at least five characters.</p>}
          {searchParams?.error === "date" && <p role="alert" className="text-xs font-semibold text-rose-700 sm:col-span-2">Check the date range and try again.</p>}
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button type="submit" className="min-h-11 rounded-xl bg-indigo-700 px-5 text-sm font-bold text-white hover:bg-indigo-800">Search conversations</button>
            <Link href="/messages/oversight" className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700">Clear</Link>
          </div>
        </form>
      </section>

      {audit && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900">Search results</h2>
            <span className="text-xs text-slate-500">{eligibleConversations.length} eligible conversation(s) · search recorded</span>
          </div>
          <div className="divide-y divide-slate-100">
            {eligibleConversations.map((conversation) => (
              <Link key={conversation.id} href={"/messages/oversight/" + conversation.id + "?auditId=" + encodeURIComponent(audit.id)} className="flex min-h-16 items-center justify-between gap-3 py-3 hover:bg-slate-50">
                <span className="min-w-0">
                  <span className="block break-words text-sm font-semibold text-slate-900">{conversation.members.map((member) => member.user.name + " (" + member.user.role.replace("_", " ") + ")").join(" ↔ ")}</span>
                  <span className="mt-1 block text-xs text-slate-500">{conversation._count.messages} message(s){conversation.messages[0] ? " · Latest in range " + conversation.messages[0].createdAt.toLocaleString() : ""}</span>
                </span>
                <span className="shrink-0 rounded-lg border border-indigo-100 px-3 py-2 text-xs font-semibold text-indigo-700">Read-only view →</span>
              </Link>
            ))}
            {!eligibleConversations.length && <p className="py-8 text-center text-sm text-slate-500">No eligible conversations match this search.</p>}
          </div>
        </section>
      )}
    </main>
  );
}
