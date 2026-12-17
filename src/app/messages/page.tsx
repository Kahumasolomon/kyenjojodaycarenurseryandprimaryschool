import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { canMessageUser } from "@/lib/messaging";
import Link from "next/link";
import RefreshWhileVisible from "@/components/RefreshWhileVisible";
import {
  createGroupConversationAction,
  createSchoolAnnouncementAction,
  openDirectConversationAction,
} from "./actions";

export const dynamic = "force-dynamic";

function shortTime(date: Date) {
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString([], { day: "numeric", month: "short" });
}

export default async function MessagesInboxPage({ searchParams }: { searchParams?: { startError?: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") redirect("/login");

  const memberships = await prisma.conversationMember.findMany({
    where: { userId: user.id },
    include: {
      conversation: {
        include: {
          members: { include: { user: { select: { id: true, name: true, role: true } } } },
          messages: { orderBy: { createdAt: "desc" }, take: 1, include: { sender: { select: { name: true } } } },
        },
      },
    },
    orderBy: { conversation: { updatedAt: "desc" } },
  });

  const conversations = await Promise.all(memberships.map(async (membership) => {
    const conversation = membership.conversation;
    const latest = conversation.messages[0];
    const unread = await prisma.conversationMessage.count({
      where: {
        conversationId: conversation.id,
        senderId: { not: user.id },
        createdAt: { gt: membership.lastReadAt ?? membership.joinedAt },
      },
    });
    const otherMembers = conversation.members.filter((member) => member.userId !== user.id);
    const title = conversation.type === "DIRECT"
      ? (otherMembers[0]?.user.name ?? "Private conversation")
      : (conversation.title ?? "School group");
    return { id: conversation.id, type: conversation.type, title, otherMembers, latest, unread, updatedAt: conversation.updatedAt };
  }));

  const candidateUsers = await prisma.user.findMany({
    where: {
      status: "ACTIVE",
      id: { not: user.id },
      role: user.role === "PARENT"
        ? { in: ["ADMIN", "TEACHER"] }
        : user.role === "GATEKEEPER"
          ? { in: ["ADMIN"] }
          : user.role === "BURSAR"
            ? { in: ["ADMIN", "TEACHER", "BURSAR"] }
            : { in: ["ADMIN", "TEACHER", "PARENT", "BURSAR", "GATEKEEPER"] },
    },
    select: { id: true, name: true, role: true, teacherProfile: { select: { isHeadTeacher: true } } },
    orderBy: { name: "asc" },
  });
  const contacts = (await Promise.all(candidateUsers.map(async (candidate) =>
    await canMessageUser(user.id, candidate.id) ? candidate : null
  ))).filter((candidate): candidate is NonNullable<typeof candidate> => Boolean(candidate));

  const teacherProfile = user.role === "TEACHER"
    ? await prisma.teacherProfile.findUnique({ where: { userId: user.id }, select: { isHeadTeacher: true } })
    : null;
  const canAnnounce = user.role === "ADMIN" || teacherProfile?.isHeadTeacher === true;
  const canCreateGroup = user.role === "ADMIN" || user.role === "TEACHER";

  return (
    <main className="mx-auto w-full max-w-6xl px-3 py-5 sm:px-6 sm:py-8">
      <RefreshWhileVisible intervalMs={8000} />
      {searchParams?.startError && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {searchParams.startError === "not-allowed"
            ? "This recipient is not available for messaging from your account."
            : searchParams.startError === "invalid"
              ? "Choose a contact and enter a message before sending."
              : "The chat could not be opened. Please try again."}
        </div>
      )}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">School communication</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Messages</h1>
          <p className="mt-1 text-sm text-slate-500">Private chats, staff groups and school announcements in one inbox.</p>
        </div>
        <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">{conversations.length} conversations</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.85fr)]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
            <h2 className="font-semibold text-slate-900">Your conversations</h2>
            <p className="mt-1 text-xs text-slate-500">Only conversations you belong to appear here.</p>
          </div>
          {conversations.length ? (
            <div className="divide-y divide-slate-100">
              {conversations.map((conversation) => (
                <Link key={conversation.id} href={`/messages/${conversation.id}`} className="flex min-h-[84px] items-center gap-3 px-4 py-3 transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none sm:px-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                    {conversation.type === "ANNOUNCEMENT" ? "!" : conversation.type === "GROUP" ? "G" : conversation.title.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">{conversation.title}</p>
                      <time className="shrink-0 text-[11px] text-slate-400">{shortTime(conversation.updatedAt)}</time>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {conversation.latest ? `${conversation.latest.sender.name}: ${conversation.latest.content}` : "No messages yet"}
                    </p>
                    <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      {conversation.type === "DIRECT" ? "Private chat" : conversation.type === "GROUP" ? `Group · ${conversation.otherMembers.length + 1} members` : "School announcement"}
                    </p>
                  </div>
                  {conversation.unread > 0 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-bold text-white">{conversation.unread}</span>}
                </Link>
              ))}
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">✉</div>
              <h3 className="mt-4 font-semibold text-slate-800">Your inbox is ready</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">Private conversations, school groups and announcements will appear here. Use the options beside your inbox to start one.</p>
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-semibold text-slate-900">Contacts</h2>
                <p className="mt-1 text-xs text-slate-500">Start a private chat with a permitted school contact.</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">{contacts.length}</span>
            </div>
            {contacts.length ? (
              <div className="mt-3 max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
                {contacts.map((contact) => (
                  <form key={contact.id} action={openDirectConversationAction}>
                    <input type="hidden" name="receiverId" value={contact.id} />
                    <button className="flex min-h-[60px] w-full items-center gap-3 rounded-lg px-2 text-left transition hover:bg-emerald-50/70">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">{contact.name.slice(0, 1).toUpperCase()}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-800">{contact.name}</span>
                        <span className="mt-0.5 block text-[10px] uppercase tracking-wide text-slate-400">{contact.teacherProfile?.isHeadTeacher ? "HEAD TEACHER" : contact.role.replace("_", " ")}</span>
                      </span>
                      <span className="text-xs font-semibold text-emerald-700">Message</span>
                    </button>
                  </form>
                ))}
              </div>
            ) : <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-500">No contacts are available for this account.</p>}
          </section>

          {canCreateGroup && (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <h2 className="font-semibold text-slate-900">Create a group</h2>
              <p className="mt-1 text-xs text-slate-500">Create a shared chat for the staff and families you are permitted to contact.</p>
              <form action={createGroupConversationAction} className="mt-4 space-y-3">
                <label className="block text-xs font-semibold text-slate-600">Group name
                  <input name="title" required maxLength={100} placeholder="e.g. P3 Parents" className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
                </label>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-600">Choose at least two members</p>
                  <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2 sm:grid-cols-2">
                    {contacts.map((contact) => (
                      <label key={contact.id} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 hover:border-indigo-300 hover:bg-indigo-50/50">
                        <input type="checkbox" name="memberIds" value={contact.id} className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                        <span className="min-w-0"><span className="block truncate text-xs font-semibold text-slate-800">{contact.name}</span><span className="block text-[10px] uppercase text-slate-400">{contact.role.replace("_", " ")}</span></span>
                      </label>
                    ))}
                  </div>
                </div>
                <button className="min-h-11 w-full rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100">Create group</button>
              </form>
            </section>
          )}

          {canAnnounce && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 shadow-sm sm:p-5">
              <h2 className="font-semibold text-slate-900">School announcement</h2>
              <p className="mt-1 text-xs text-slate-600">Send an announcement to active school staff and parent accounts.</p>
              <form action={createSchoolAnnouncementAction} className="mt-4 space-y-3">
                <input name="title" required maxLength={100} placeholder="Announcement title" className="min-h-11 w-full rounded-xl border border-amber-200 bg-white px-3 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100" />
                <textarea name="content" required maxLength={4000} rows={3} placeholder="Write the announcement…" className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100" />
                <button className="min-h-11 w-full rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700">Publish announcement</button>
              </form>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
