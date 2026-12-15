import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { canAccessConversation, canPostToConversation } from "@/lib/conversations";
import { sendConversationMessageAction } from "../actions";
import MarkConversationRead from "./MarkConversationRead";
import RefreshWhileVisible from "@/components/RefreshWhileVisible";

export const dynamic = "force-dynamic";

export default async function ConversationPage({ params }: { params: { conversationId: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") redirect("/login");
  const conversationId = params.conversationId;
  if (!(await canAccessConversation(user.id, conversationId))) notFound();

  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, members: { some: { userId: user.id } } },
    include: {
      members: { include: { user: { select: { id: true, name: true, role: true } } } },
      messages: { orderBy: { createdAt: "desc" }, take: 100, include: { sender: { select: { id: true, name: true } } } },
    },
  });
  if (!conversation) notFound();

  const otherMembers = conversation.members.filter((member) => member.userId !== user.id);
  const title = conversation.type === "DIRECT"
    ? (otherMembers[0]?.user.name ?? "Private conversation")
    : (conversation.title ?? "School group");
  const messages = [...conversation.messages].reverse();
  const canPost = await canPostToConversation(user.id, conversationId);
  const action = sendConversationMessageAction;

  return (
    <main className="mx-auto flex h-[calc(100dvh-72px)] max-w-5xl flex-col px-2 py-3 sm:px-5 sm:py-6">
      <RefreshWhileVisible intervalMs={5000} />
      <MarkConversationRead conversationId={conversationId} />
      <div className="mb-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-sm sm:px-4">
        <Link href="/messages" aria-label="Back to messages" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xl text-slate-700 hover:bg-slate-200">‹</Link>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
          {conversation.type === "ANNOUNCEMENT" ? "!" : conversation.type === "GROUP" ? "G" : title.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">{title}</h1>
          <p className="truncate text-xs text-slate-500">
            {conversation.type === "DIRECT" ? otherMembers[0]?.user.role ?? "Private chat" : `${otherMembers.length + 1} members · ${conversation.type === "ANNOUNCEMENT" ? "School announcement" : "Group chat"}`}
          </p>
        </div>
      </div>

      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#f4f7fb] shadow-sm">
        <div className="flex-1 space-y-3 overflow-y-auto p-3 sm:p-5">
          {messages.length ? messages.map((message) => {
            const own = message.senderId === user.id;
            return (
              <div key={message.id} className={`flex ${own ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-sm sm:max-w-[75%] ${own ? "rounded-br-md bg-indigo-600 text-white" : "rounded-bl-md border border-slate-200 bg-white text-slate-800"}`}>
                  {!own && <p className="mb-1 text-[11px] font-bold text-indigo-700">{message.sender.name}</p>}
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{message.content}</p>
                  <time className={`mt-1 block text-right text-[10px] ${own ? "text-indigo-100" : "text-slate-400"}`}>
                    {message.createdAt.toLocaleDateString([], { day: "numeric", month: "short" })} · {message.createdAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </time>
                </div>
              </div>
            );
          }) : <p className="py-12 text-center text-sm text-slate-500">No messages in this conversation yet.</p>}
        </div>

        {canPost ? (
          <form action={action} className="border-t border-slate-200 bg-white p-3 sm:p-4">
            <input type="hidden" name="conversationId" value={conversationId} />
            <div className="flex items-end gap-2">
              <textarea name="content" required maxLength={4000} rows={2} placeholder="Type a message…" className="min-h-[48px] max-h-32 flex-1 resize-y rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
              <button className="min-h-12 shrink-0 rounded-2xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700">Send</button>
            </div>
          </form>
        ) : (
          <div className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500">This announcement is read-only for recipients.</div>
        )}
      </section>
    </main>
  );
}
