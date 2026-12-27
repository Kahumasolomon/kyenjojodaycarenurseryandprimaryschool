import type { Role } from "@prisma/client";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { canOverseePrivateConversations } from "@/lib/messaging";
import MessagesNavigation from "../../MessagesNavigation";
import OversightNotice from "../../OversightNotice";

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
    return null;
  }
}

export default async function OversightConversationPage({
  params,
  searchParams,
}: {
  params: { conversationId: string };
  searchParams?: { auditId?: string };
}) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER" || user.role === "GATEKEEPER") redirect("/login");
  const canOversee = await canOverseePrivateConversations(user.id, user.role);
  if (!canOversee) redirect("/messages");

  const auditId = searchParams?.auditId || "";
  if (!auditId) notFound();
  const searchAudit = await prisma.auditLog.findFirst({
    where: { id: auditId, userId: user.id, action: "PRIVATE_CONVERSATION_OVERSIGHT_SEARCH" },
    select: { id: true, details: true },
  });
  if (!searchAudit) notFound();
  const criteria = parseCriteria(searchAudit.details);
  if (!criteria || criteria.reason.length < 5) notFound();

  const fromDate = criteria.from ? new Date(criteria.from) : null;
  const toDate = criteria.to ? new Date(criteria.to + "T23:59:59.999") : null;
  const dateFilter = {
    ...(fromDate ? { gte: fromDate } : {}),
    ...(toDate ? { lte: toDate } : {}),
  };
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: params.conversationId,
      type: "DIRECT",
      members: { every: { user: { role: { in: eligibleRoles } } } },
    },
    include: {
      members: { include: { user: { select: { id: true, name: true, role: true } } } },
      messages: {
        where: {
          deletedAt: null,
          createdAt: dateFilter,
          ...(criteria.query ? { content: { contains: criteria.query, mode: "insensitive" } } : {}),
        },
        orderBy: { createdAt: "asc" },
        take: 300,
        include: {
          sender: { select: { id: true, name: true } },
          attachments: { where: { deletedAt: null }, select: { id: true, originalName: true, mimeType: true, sizeBytes: true } },
        },
      },
    },
  });
  if (!conversation || conversation.members.length !== 2 || !conversation.members.every((member) => eligibleRoles.includes(member.user.role))) notFound();

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "PRIVATE_CONVERSATION_OVERSIGHT_OPEN",
      details: JSON.stringify({
        conversationId: conversation.id,
        participants: conversation.members.map((member) => ({ id: member.user.id, role: member.user.role })),
        reason: criteria.reason,
        searchAuditId: searchAudit.id,
      }),
    },
  });

  const participants = conversation.members.map((member) => member.user.name + " (" + member.user.role.replace("_", " ") + ")").join(" ↔ ");
  return (
    <main className="mx-auto min-h-[100dvh] w-full max-w-5xl space-y-4 bg-[#f8f7f4] px-3 py-4 sm:px-6 sm:py-6">
      <OversightNotice acknowledgedAt={user.oversightNoticeAcknowledgedAt} />
      <header className="flex items-center gap-3">
        <MessagesNavigation role={user.role as "ADMIN" | "TEACHER" | "PARENT" | "BURSAR" | "GATEKEEPER" | "OTHER_STAFF" | "SUB_ADMIN"} canOversee={canOversee} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Read-only oversight</p>
          <h1 className="text-xl font-bold text-slate-900">Private conversation</h1>
        </div>
        <Link href={"/messages/oversight?auditId=" + encodeURIComponent(searchAudit.id)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">Back to results</Link>
      </header>
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-bold text-amber-950">{participants}</p>
        <p className="mt-1 text-xs leading-5 text-amber-900">This access has been recorded in the audit log. Reason: {criteria.reason}</p>
        <p className="mt-1 text-[11px] text-amber-800">Read-only access. No editing, forwarding, deletion or participant actions are available here.</p>
      </section>
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {conversation.messages.map((message) => (
          <article key={message.id} className={"flex " + (message.senderId === user.id ? "justify-end" : "justify-start")}>
            <div className="max-w-[92%] rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-3 sm:max-w-[78%]">
              <p className="mb-1 text-[11px] font-bold text-indigo-800">{message.sender.name}</p>
              <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">{message.content}</p>
              {message.attachments.map((attachment) => (
                <p key={attachment.id} className="mt-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-600">Attachment: {attachment.originalName} · {attachment.mimeType}</p>
              ))}
              <time className="mt-2 block text-right text-[10px] text-slate-400">{message.createdAt.toLocaleString()}</time>
            </div>
          </article>
        ))}
        {!conversation.messages.length && <p className="py-8 text-center text-sm text-slate-500">No messages match the date and keyword filters in this conversation.</p>}
      </section>
    </main>
  );
}
