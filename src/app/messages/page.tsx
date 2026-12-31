import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { canAddUserToGroup, canMessageUser, hasSubAdminPermission, canOverseePrivateConversations } from "@/lib/messaging";
import { canAccessConversation } from "@/lib/conversations";
import { ensureSchoolCommunicationGroups } from "@/lib/class-groups";
import { getPublicSettings } from "@/lib/settings";
import Link from "next/link";
import UserAvatar from "@/components/UserAvatar";
import RefreshWhileVisible from "@/components/RefreshWhileVisible";
import MessagesNavigation from "./MessagesNavigation";
import LiveMessageSearch from "./LiveMessageSearch";
import OversightNotice from "./OversightNotice";
import MarkConversationsDelivered from "./MarkConversationsDelivered";
import ConversationListActions from "./ConversationListActions";
import ConversationBulkSelection from "./ConversationBulkSelection";
import ConversationSelectionCheckbox from "./ConversationSelectionCheckbox";
import AdminGroupActions from "./AdminGroupActions";
import { openComplaintConversationAction, resolveComplaintAction, deleteComplaintAction } from "@/app/admin/messages/actions";
import {
  createGroupConversationAction,
  createSchoolAnnouncementAction,
  openDirectConversationAction,
} from "./actions";

export const dynamic = "force-dynamic";

type View = "chats" | "unread" | "announcements" | "media" | "archived" | "contacts" | "groups" | "concerns";

function displayMessageText(value: string) {
  return value.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").replace(/\\r/g, "\n");
}

function shortTime(date: Date) {
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString([], { day: "numeric", month: "short" });
}

function roleLabel(role: string, isHeadTeacher?: boolean) {
  if (isHeadTeacher) return "Head Teacher";
  return role.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function MessagesInboxPage({
  searchParams,
}: {
  searchParams?: { startError?: string; view?: string; q?: string; conversationId?: string };
}) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") redirect("/login");
  if (user.role === "GATEKEEPER") redirect("/gatekeeper");
  await ensureSchoolCommunicationGroups();
  const schoolBadgeSrc = (await getPublicSettings()).logo_path;

  const requestedView = searchParams?.view;
  const allowedViews: View[] = ["chats", "unread", "announcements", "media", "archived", "contacts", "groups"];
  const activeView: View = requestedView === "concerns" && user.role === "ADMIN"
    ? "concerns"
    : allowedViews.includes(requestedView as View) ? requestedView as View : "chats";
  const query = (searchParams?.q ?? "").trim().toLocaleLowerCase();

  const memberships = await prisma.conversationMember.findMany({
    where: { userId: user.id },
    include: {
      conversation: {
        include: {
          members: { include: { user: { select: { id: true, name: true, role: true, photoUrl: true } } } },
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: { sender: { select: { name: true, role: true, photoUrl: true } } },
          },
        },
      },
    },
    orderBy: { conversation: { updatedAt: "desc" } },
  });

  const visibleMemberships = (await Promise.all(memberships.map(async (membership) => ({
    membership,
    allowed: await canAccessConversation(user.id, membership.conversationId),
  })))).filter((item) => item.allowed).map((item) => item.membership);

  const matchingMessageRows = query ? await prisma.conversationMessage.findMany({
    where: {
      content: { contains: query, mode: "insensitive" },
      deletedAt: null,
      hiddenForUsers: { none: { userId: user.id } },
      conversation: { members: { some: { userId: user.id, hiddenAt: null } } },
    },
    select: { conversationId: true },
    distinct: ["conversationId"],
    take: 500,
  }) : [];
  const matchingMessageConversationIds = new Set(matchingMessageRows.map((item) => item.conversationId));

  const announcementRows = await prisma.conversationMessage.findMany({
    where: {
      kind: "ANNOUNCEMENT",
      deletedAt: null,
      conversation: { members: { some: { userId: user.id, hiddenAt: null } } },
    },
    select: { conversationId: true },
    distinct: ["conversationId"],
  });
  const announcementConversationIds = new Set(announcementRows.map((item) => item.conversationId));

  const allConversations = await Promise.all(
    visibleMemberships.map(async (membership) => {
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
      const title =
        conversation.type === "DIRECT"
          ? otherMembers[0]?.user.name ?? "Private conversation"
          : conversation.title ?? "School group";
      return {
        id: conversation.id,
        type: conversation.type,
        title,
        avatar: conversation.type === "DIRECT" ? (otherMembers[0]?.user ?? null) : null,
        memberCount: conversation.members.length,
        latest,
        unread,
        updatedAt: conversation.updatedAt,
        isPinned: membership.isPinned,
        isMuted: membership.isMuted,
        archivedAt: membership.archivedAt,
        systemGroupKey: conversation.systemGroupKey,
        hasAnnouncements: conversation.type === "ANNOUNCEMENT" || announcementConversationIds.has(conversation.id),
      };
    }),
  );

  const adminGroups = user.role === "ADMIN"
    ? await prisma.conversation.findMany({
        where: { type: "GROUP", members: { some: { userId: user.id, hiddenAt: null } } },
        include: {
          members: true,
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: { sender: { select: { name: true } } },
          },
        },
        orderBy: { updatedAt: "desc" },
      })
    : [];

  const candidateUsers = await prisma.user.findMany({
    where: {
      status: "ACTIVE",
      id: { not: user.id },
      role:
        user.role === "PARENT"
          ? { in: ["ADMIN", "TEACHER", "OTHER_STAFF", "BURSAR", "SUB_ADMIN"] }
          : user.role === "BURSAR"
              ? { in: ["ADMIN", "TEACHER", "BURSAR", "OTHER_STAFF", "PARENT", "SUB_ADMIN"] }
              : user.role === "OTHER_STAFF"
                ? { in: ["ADMIN", "TEACHER", "PARENT", "BURSAR", "OTHER_STAFF", "SUB_ADMIN"] }
                : { in: ["ADMIN", "TEACHER", "PARENT", "BURSAR", "GATEKEEPER", "OTHER_STAFF", "SUB_ADMIN"] },
    },
    select: {
      id: true,
      name: true,
      role: true,
      photoUrl: true,
      teacherProfile: { select: { isHeadTeacher: true } },
    },
    orderBy: { name: "asc" },
  });
  const contacts = (
    await Promise.all(
      candidateUsers.map(async (candidate) =>
        (await canMessageUser(user.id, candidate.id)) ? candidate : null,
      ),
    )
  ).filter((candidate): candidate is NonNullable<typeof candidate> => Boolean(candidate));

  // Complaint tickets are handled centrally by Admin. Parents and Teachers
  // continue their communication in ordinary message conversations.
  const complaints = user.role === "ADMIN"
    ? await prisma.complaint.findMany({
        include: { parent: { select: { id: true, name: true } }, recipient: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const visibleComplaints = complaints.filter((complaint) =>
    !query ||
    complaint.ticketNo.toLocaleLowerCase().includes(query) ||
    complaint.subject.toLocaleLowerCase().includes(query) ||
    complaint.description.toLocaleLowerCase().includes(query) ||
    complaint.parent.name.toLocaleLowerCase().includes(query) ||
    (complaint.recipient?.name ?? "").toLocaleLowerCase().includes(query)
  );

  const teacherProfile =
    user.role === "TEACHER"
      ? await prisma.teacherProfile.findUnique({
          where: { userId: user.id },
          select: { isHeadTeacher: true, classTeacherAssignment: { select: { id: true } } },
        })
      : null;
  const canAnnounce = user.role === "ADMIN" || teacherProfile?.isHeadTeacher === true || (user.role === "SUB_ADMIN" && await hasSubAdminPermission(user.id, "publish_announcements"));
  const canCreateGroup = user.role === "ADMIN" || user.role === "TEACHER" || (user.role === "SUB_ADMIN" && await hasSubAdminPermission(user.id, "manage_groups"));
  const canOversee = await canOverseePrivateConversations(user.id, user.role);
  const groupCandidateUsers = canCreateGroup ? await prisma.user.findMany({
    where: {
      status: "ACTIVE",
      id: { not: user.id },
      role: { in: ["ADMIN", "TEACHER", "PARENT", "BURSAR", "GATEKEEPER", "OTHER_STAFF", "SUB_ADMIN"] },
    },
    select: { id: true, name: true, role: true, photoUrl: true, teacherProfile: { select: { isHeadTeacher: true } } },
    orderBy: { name: "asc" },
  }) : [];
  const groupContacts = (await Promise.all(groupCandidateUsers.map(async (candidate) =>
    candidate.role === "OTHER_STAFF" || await canAddUserToGroup(user.id, candidate.id) ? candidate : null
  ))).filter((candidate): candidate is NonNullable<typeof candidate> => Boolean(candidate));

  const filteredConversations = allConversations.filter((item) => {
    if (!query) return true;
    return (
      item.title.toLocaleLowerCase().includes(query) ||
      displayMessageText(item.latest?.content ?? "").toLocaleLowerCase().includes(query) || matchingMessageConversationIds.has(item.id)
    );
  });
  const filteredContacts = contacts.filter((contact) =>
    !query ||
    contact.name.toLocaleLowerCase().includes(query) ||
    roleLabel(contact.role, contact.teacherProfile?.isHeadTeacher).toLocaleLowerCase().includes(query),
  );
  const chatItems = filteredConversations.filter((item) => activeView === "unread"
    ? !item.archivedAt && item.unread > 0
    : activeView === "announcements"
      ? !item.archivedAt && item.hasAnnouncements
      : activeView === "archived" ? Boolean(item.archivedAt) : !item.archivedAt)
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.updatedAt.getTime() - a.updatedAt.getTime());
  const mediaItems = activeView === "media" ? await prisma.conversationAttachment.findMany({
    where: {
      deletedAt: null,
      expiresAt: { gt: new Date() },
      OR: query ? [
        { originalName: { contains: query, mode: "insensitive" } },
        { message: { content: { contains: query, mode: "insensitive" } } },
        { message: { sender: { name: { contains: query, mode: "insensitive" } } } },
      ] : undefined,
      message: {
        conversationId: searchParams?.conversationId || undefined,
        hiddenForUsers: { none: { userId: user.id } },
        conversation: { members: { some: { userId: user.id, hiddenAt: null } } },
      },
    },
    include: {
      message: {
        select: {
          id: true, content: true, createdAt: true, conversationId: true,
          sender: { select: { name: true } },
          conversation: { select: { title: true, type: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  }) : [];
  const groupItems = user.role === "ADMIN"
    ? adminGroups.filter((item) => !query || item.title?.toLocaleLowerCase().includes(query) || (item.messages[0]?.content ?? "").toLocaleLowerCase().includes(query) || matchingMessageConversationIds.has(item.id)).map((item) => ({
        id: item.id,
        type: item.type,
        systemGroupKey: item.systemGroupKey,
        title: item.title ?? "School group",
        memberCount: item.members.length,
        latest: item.messages[0] ?? null,
        unread: 0,
        updatedAt: item.updatedAt,
      }))
    : filteredConversations.filter((item) => item.type === "GROUP");
  const tabs: { key: View; label: string; count: number }[] = [
    { key: "chats", label: "All", count: allConversations.filter((item) => !item.archivedAt).length },
    { key: "unread", label: "Unread", count: allConversations.filter((item) => !item.archivedAt && item.unread > 0).length },
    { key: "groups", label: "Groups", count: allConversations.filter((item) => !item.archivedAt && item.type === "GROUP").length },
    { key: "announcements", label: "Announcements", count: allConversations.filter((item) => !item.archivedAt && item.hasAnnouncements).length },
    { key: "media", label: "Media", count: mediaItems.length },
    { key: "archived", label: "Archived", count: allConversations.filter((item) => Boolean(item.archivedAt)).length },
    { key: "contacts", label: "Contacts", count: contacts.length },
    ...(user.role === "ADMIN" ? [{ key: "concerns" as const, label: "Tickets", count: complaints.length }] : []),
  ];

  return (
    <main className="mx-auto min-h-[100dvh] w-full max-w-6xl bg-[#f8f7f4] px-3 py-3 sm:min-h-0 sm:px-6 sm:py-5">
      <RefreshWhileVisible intervalMs={5000} />
      <OversightNotice acknowledgedAt={user.oversightNoticeAcknowledgedAt} />
      <MarkConversationsDelivered conversationIds={visibleMemberships.map((membership) => membership.conversationId)} />
      <header className="sticky top-0 z-40 -mx-3 mb-3 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-[#f8f7f4]/95 px-3 py-2 shadow-sm backdrop-blur sm:static sm:mx-0 sm:mb-4 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:shadow-none sm:backdrop-blur-none">
        <MessagesNavigation role={user.role as "ADMIN" | "TEACHER" | "PARENT" | "BURSAR" | "GATEKEEPER" | "OTHER_STAFF" | "SUB_ADMIN"} canAccessProgressions={!!teacherProfile?.isHeadTeacher || !!teacherProfile?.classTeacherAssignment} canOversee={canOversee} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-bold tracking-tight text-[#1E40AF] sm:text-3xl">Communication</h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">Your school conversations</p>
        </div>
        <Link href="/messages?view=contacts" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-[#1E40AF] px-4 text-sm font-semibold text-white shadow-[0_5px_14px_rgba(30,64,175,0.18)] transition hover:bg-[#1E3A8A]">
          <span aria-hidden="true" className="text-lg leading-none">＋</span> {user.role === "PARENT" ? "New message" : "New chat"}
        </Link>
      </header>

      {searchParams?.startError && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {searchParams.startError === "not-allowed"
            ? "This recipient is not available for messaging from your account."
            : searchParams.startError === "invalid"
              ? "Choose a contact and enter a message before sending."
              : "The chat could not be opened. Please try again."}
        </div>
      )}

      <nav aria-label="Chat options" className="sticky top-[68px] z-30 -mx-3 mb-3 flex items-center gap-2 overflow-x-auto border-b border-slate-200/70 bg-[#f8f7f4]/95 px-3 pb-2 pt-1 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:pb-1 sm:pt-0 sm:backdrop-blur-none">
        {tabs.map((tab) => <Link key={tab.key} href={tab.key === "chats" ? "/messages" : "/messages?view=" + tab.key} aria-current={activeView === tab.key ? "page" : undefined} className={activeView === tab.key ? "shrink-0 min-h-10 rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-900" : "shrink-0 min-h-10 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}>{tab.label}{tab.key === "unread" && tab.count > 0 ? " · " + tab.count : ""}</Link>)}
      </nav>

      <section className="overflow-visible rounded-[20px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.035)]">
        <div className="sticky top-[116px] z-20 border-b border-slate-100 bg-white px-3 py-3 shadow-[0_2px_8px_rgba(15,23,42,0.035)] sm:static sm:px-5 sm:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-800">
                {activeView === "chats" ? "Chats" : activeView === "unread" ? "Unread messages" : activeView === "announcements" ? "Announcements" : activeView === "archived" ? "Archived chats" : activeView === "media" ? "Shared media" : activeView === "contacts" ? "Your contacts" : activeView === "groups" ? "Your groups" : "School tickets"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {["chats", "unread", "announcements", "archived", "media"].includes(activeView)
                  ? (activeView === "media" ? "Photos, voice notes and documents shared in your conversations." : user.role === "PARENT" ? "Tap any conversation to read and reply." : "Tap a conversation to open it.")
                  : activeView === "contacts"
                    ? "Choose someone from the school to start a private chat."
                    : activeView === "groups" ? "Shared conversations with the people in your school community." : "Admin manages school tickets here and can open the related conversation."}
              </p>
            </div>
            <div className="w-full sm:w-auto"><LiveMessageSearch view={activeView} initialQuery={searchParams?.q ?? ""} conversationId={searchParams?.conversationId} /></div>
          </div>
        </div>

        {["chats", "unread", "announcements", "archived"].includes(activeView) && (
          chatItems.length ? (
            <ConversationBulkSelection count={chatItems.length}>
            <div className="divide-y divide-slate-100">
              {chatItems.map((item) => (
                <div key={item.id} data-conversation-row={item.id} className="flex min-h-[84px] items-center gap-2 px-3 py-2.5 transition hover:bg-blue-50/60 sm:px-5">
                  <ConversationSelectionCheckbox value={item.id} label={"Select " + item.title} />
                  <Link href={"/messages/" + item.id} className="flex min-w-0 flex-1 items-center gap-3 py-1 focus:outline-none">
                    {item.type === "DIRECT" && item.avatar ? <UserAvatar name={item.avatar.name} role={item.avatar.role} photoUrl={item.avatar.photoUrl} size={50} /> : item.type === "ANNOUNCEMENT" ? <span className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full bg-amber-100 text-base font-bold text-amber-800">!</span> : <img src={schoolBadgeSrc} alt="School badge" className="h-[50px] w-[50px] shrink-0 rounded-full border border-slate-200 bg-white object-contain p-1" />}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="min-w-0 break-words text-sm font-semibold text-slate-900">{item.title}</span>
                        <time className="shrink-0 text-[11px] text-slate-400">{shortTime(item.updatedAt)}</time>
                      </span>
                      <span className="mt-1 line-clamp-2 break-words text-[13px] leading-snug text-slate-500">{item.latest ? item.latest.sender.name + ": " + (item.latest.kind === "ANNOUNCEMENT" ? "📢 " + (item.latest.announcementTitle || "Announcement") + " · " : "") + displayMessageText(item.latest.content) : "No messages yet"}</span>
                      <span className="mt-1 block text-[10px] font-medium uppercase tracking-wide text-slate-400">{item.type === "GROUP" ? item.memberCount + " members · Group chat" + (item.hasAnnouncements ? " · Official announcement" : "") : item.type === "ANNOUNCEMENT" ? "School announcement" : "Private chat"}</span>
                    </span>
                  </Link>
                  <span className="flex shrink-0 items-center gap-1">
                    {item.isMuted && <span title="Muted" className="text-xs text-slate-400">🔇</span>}
                    {item.isPinned && <span title="Pinned" className="text-xs text-slate-400">📌</span>}
                    {item.unread > 0 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#1E40AF] px-1.5 text-[11px] font-bold text-white">{item.unread}</span>}
                    <ConversationListActions conversationId={item.id} isPinned={item.isPinned} isMuted={item.isMuted} isArchived={Boolean(item.archivedAt)} />
                  </span>
                </div>
              ))}
            </div>
            </ConversationBulkSelection>
          ) : (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl text-[#1E40AF]">✉</div>
              <h3 className="mt-4 font-semibold text-slate-900">{activeView === "unread" ? "No unread messages" : activeView === "archived" ? "No archived chats" : activeView === "announcements" ? "No announcements yet" : "No chats yet"}</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">Your school conversations will appear here.</p>
            </div>
          )
        )}

        {activeView === "media" && (
          <>
          {searchParams?.conversationId && <div className="border-b border-slate-100 px-4 py-2"><Link href={"/messages/" + searchParams.conversationId} className="text-xs font-semibold text-[#1E40AF]">← Back to conversation</Link><span className="ml-3 text-[10px] text-slate-500">Shared media in this conversation</span></div>}
          {mediaItems.length ? (
            <div className="divide-y divide-slate-100">
              {mediaItems.map((attachment) => (
                <a key={attachment.id} href={"/api/messages/attachments/" + attachment.id} target="_blank" rel="noreferrer" className="flex min-h-[72px] items-center gap-3 px-4 py-3 hover:bg-blue-50/40 sm:px-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg">{attachment.mimeType.startsWith("audio/") ? "🎙" : attachment.mimeType.startsWith("image/") ? "📷" : "📄"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-800">{attachment.originalName}</span>
                    <span className="mt-1 block truncate text-xs text-slate-500">{attachment.message.conversation.title || "Private conversation"} · {attachment.message.sender.name}</span>
                  </span>
                  <span className="text-xs font-semibold text-[#1E40AF]">Open</span>
                </a>
              ))}
            </div>
          ) : <p className="px-5 py-10 text-center text-sm text-slate-500">No shared media or documents yet.</p>}
          </>
        )}
        {activeView === "contacts" && (
          filteredContacts.length ? (
            <div className="divide-y divide-slate-100">
              {filteredContacts.map((contact) => (
                <form key={contact.id} action={openDirectConversationAction}>
                  <input type="hidden" name="receiverId" value={contact.id} />
                  <button className="flex min-h-[72px] w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-blue-50/40 sm:px-5">
                    <UserAvatar name={contact.name} role={contact.role} photoUrl={contact.photoUrl} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-semibold text-slate-900">{contact.name}</span>
                      <span className="mt-1 block text-xs text-slate-500">{roleLabel(contact.role, contact.teacherProfile?.isHeadTeacher)}</span>
                    </span>
                    <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A]">Message</span>
                  </button>
                </form>
              ))}
            </div>
          ) : (
            <div className="px-6 py-14 text-center text-sm text-slate-500">No matching contacts are available for this account.</div>
          )
        )}

        {activeView === "groups" && (
          <div>
            {groupItems.length ? (
              <ConversationBulkSelection count={groupItems.length}>
              <div className="divide-y divide-slate-100">
                {groupItems.map((item) => (
                  <div key={item.id} data-conversation-row={item.id} className="flex min-h-[76px] items-center gap-3 px-4 py-3 transition hover:bg-blue-50/40 sm:px-5">
                    <ConversationSelectionCheckbox value={item.id} label={"Select " + item.title} />
                    <img src={schoolBadgeSrc} alt="School badge" className="h-11 w-11 shrink-0 rounded-full border border-slate-200 bg-white object-contain p-1" />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-semibold text-slate-900">{item.title}</span>
                      <span className="mt-1 line-clamp-2 break-words text-xs text-slate-500">{item.latest ? `${item.latest.sender.name}: ${displayMessageText(item.latest.content)}` : "Group created — start the conversation"}</span>
                      <span className="mt-1 block text-[10px] uppercase tracking-wide text-slate-400">{item.memberCount} members</span>
                    </span>
                    {item.unread > 0 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#1E40AF] px-1.5 text-[11px] font-bold text-white">{item.unread}</span>}
                  {item.systemGroupKey ? <><span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-emerald-700">Auto-managed</span><Link href={`/messages/${item.id}`} className="min-h-9 rounded-lg px-3 text-xs font-semibold text-[#1E40AF] hover:bg-blue-50">Open</Link></> : user.role === "ADMIN" ? <AdminGroupActions conversationId={item.id} title={item.title} availableUsers={groupContacts.filter((contact) => !adminGroups.find((group) => group.id === item.id)?.members.some((member) => member.userId === contact.id))} /> : <Link href={`/messages/${item.id}`} className="min-h-9 rounded-lg px-3 text-xs font-semibold text-[#1E40AF] hover:bg-blue-50">Open</Link>}
                  </div>
                ))}
              </div>
              </ConversationBulkSelection>
            ) : (
              <div className="px-6 py-8 text-center text-sm text-slate-500">No groups yet. Create one below to bring a team or parent community together.</div>
            )}

            {canCreateGroup && (
              <details className="border-t border-slate-100 bg-slate-50/70">
                <summary className="cursor-pointer list-none px-4 py-4 text-sm font-semibold text-slate-900 marker:hidden sm:px-5">
                  <span className="flex items-center justify-between gap-3">
                    <span>Create a group</span>
                    <span className="text-xs font-medium text-slate-500">Add a group conversation</span>
                  </span>
                </summary>
                <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                  <p className="text-xs text-slate-500">Name the group and select at least two contacts. You will be added automatically.</p>
                <form action={createGroupConversationAction} className="mt-4 space-y-4">
                  <label className="block text-xs font-semibold text-slate-600">
                    Group name
                    <input name="title" required maxLength={100} placeholder="e.g. P3 Parents" className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#1E40AF] focus:ring-2 focus:ring-blue-100" />
                  </label>
                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-600">Select group members</p>
                    <div className="grid max-h-64 grid-cols-1 gap-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 sm:grid-cols-2">
                      {groupContacts.map((contact) => (
                        <label key={contact.id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-blue-50">
                          <input type="checkbox" name="memberIds" value={contact.id} className="h-4 w-4 rounded border-slate-300 text-[#1E40AF] focus:ring-blue-600" />
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-semibold text-slate-800">{contact.name}</span>
                            <span className="block text-[10px] text-slate-400">{roleLabel(contact.role, contact.teacherProfile?.isHeadTeacher)}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <button className="min-h-11 w-full rounded-xl bg-[#1E40AF] px-4 text-sm font-semibold text-white transition hover:bg-[#1E3A8A] sm:w-auto">Create group</button>
                  </form>
                </div>
              </details>
            )}
          </div>
        )}

        {activeView === "concerns" && (
          <div className="divide-y divide-slate-100">
            {visibleComplaints.length ? visibleComplaints.map((complaint) => {
              const hoursOpen = (Date.now() - complaint.createdAt.getTime()) / (1000 * 60 * 60);
              const escalated = complaint.status === "OPEN" && hoursOpen > 72;
              return (
                <article key={complaint.id} className="p-4 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-700">{complaint.ticketNo}</p>
                      <h3 className="mt-1 text-sm font-semibold text-slate-900">{complaint.subject}</h3>
                    </div>
                    <span className={complaint.status === "RESOLVED" ? "rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-[#1E40AF]" : escalated ? "rounded-full bg-rose-100 px-2.5 py-1 text-[10px] font-bold text-rose-700" : "rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700"}>
                      {complaint.status === "RESOLVED" ? "RESOLVED" : escalated ? "ESCALATED · 72H+" : "OPEN"}
                    </span>
                  </div>
                  {user.role !== "PARENT" && <p className="mt-1 text-xs text-slate-500">From {complaint.parent.name}{complaint.recipient ? " · Assigned to " + complaint.recipient.name : ""}</p>}
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{complaint.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <form action={openComplaintConversationAction}>
                      <input type="hidden" name="id" value={complaint.id} />
                      <button className="inline-flex min-h-9 items-center rounded-lg bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">{complaint.recipient ? "Open & take over" : "Open School Office chat"}</button>
                    </form>
                    {complaint.status === "OPEN" && (
                      <form action={resolveComplaintAction}>
                        <input type="hidden" name="id" value={complaint.id} />
                        <button className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Mark resolved</button>
                      </form>
                    )}
                    <details className="relative">
                      <summary className="min-h-9 cursor-pointer list-none rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">Delete ticket</summary>
                      <div className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-rose-200 bg-white p-3 shadow-xl">
                        <p className="text-xs leading-relaxed text-slate-600">Permanently remove this ticket record? Its conversation history and other school records will be kept.</p>
                        <form action={deleteComplaintAction} className="mt-3">
                          <input type="hidden" name="id" value={complaint.id} />
                          <button className="min-h-10 w-full rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700">Confirm delete ticket</button>
                        </form>
                      </div>
                    </details>
                    <span className="text-[11px] text-slate-400">{complaint.createdAt.toLocaleDateString()}</span>
                  </div>
                </article>
              );
            }) : user.role !== "PARENT" ? (
              <p className="px-5 py-10 text-center text-sm text-slate-500">No complaints are assigned here.</p>
            ) : (
              <p className="px-5 py-8 text-center text-sm text-slate-500">You have no submitted concerns yet.</p>
            )}
          </div>
        )}
      </section>

      {activeView === "groups" && canAnnounce && (
        <details className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/60">
          <summary className="cursor-pointer list-none px-4 py-4 text-sm font-semibold text-slate-900 marker:hidden sm:px-5">
            <span className="flex items-center justify-between gap-3">
              <span>School announcement</span>
              <span className="text-xs font-medium text-slate-600">Publish an update</span>
            </span>
          </summary>
          <div className="px-4 pb-4 sm:px-5 sm:pb-5">
            <p className="text-xs text-slate-600">Official announcements are posted inside the selected group conversation. Parents can reply there as ordinary group messages.</p>
            <form action={createSchoolAnnouncementAction} className="mt-4 grid gap-3 sm:grid-cols-2">
              <input name="title" required maxLength={100} placeholder="Announcement title" className="min-h-11 rounded-xl border border-amber-200 bg-white px-3 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100" />
              <select name="audience" defaultValue="school" className="min-h-11 rounded-xl border border-amber-200 bg-white px-3 text-sm text-slate-700">
                <option value="school">Whole school · School Community</option>
                {groupItems.filter((item) => item.systemGroupKey !== "school:all").map((item) => <option key={item.id} value={"group:" + item.id}>{item.title}</option>)}
              </select>
              <textarea name="content" required maxLength={4000} rows={3} placeholder="Write the announcement…" className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 sm:col-span-2" />
              <label className="flex min-h-10 items-center gap-2 text-xs font-medium text-slate-700 sm:col-span-2"><input type="checkbox" name="requiresAcknowledgement" className="h-4 w-4" /> Require parents and staff to acknowledge this announcement</label>
              <button className="min-h-11 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 sm:col-span-2">Publish announcement</button>
            </form>
          </div>
        </details>
      )}
    </main>
  );
}
