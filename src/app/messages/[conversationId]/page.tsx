import UserAvatar from "@/components/UserAvatar";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { canAccessConversation, canPostToConversation } from "@/lib/conversations";
import { canAddUserToGroup, canMessageUser } from "@/lib/messaging";
import { sendConversationMessageAction, requestAttachmentReshareAction, openDirectConversationAction, createSchoolAnnouncementAction } from "../actions";
import MarkConversationRead from "./MarkConversationRead";
import MessageMoreMenu from "./MessageMoreMenu";
import { acknowledgeAnnouncementAction } from "../actions";
import MessageReactions from "./MessageReactions";
import ChatScrollManager from "./ChatScrollManager";
import ConversationMoreMenu from "./ConversationMoreMenu";
import ConversationInfoPanel from "./ConversationInfoPanel";
import ConversationMessageSearch from "./ConversationMessageSearch";
import MessageTextInput from "./MessageTextInput";
import MessageLearnerPicker from "./MessageLearnerPicker";
import VoiceUploadBubble from "./VoiceUploadBubble";
import VoiceMessagePlayer from "./VoiceMessagePlayer";
import LiveMessagingUpdates from "@/components/LiveMessagingUpdates";
import MessagesNavigation from "../MessagesNavigation";
import { ensureSchoolCommunicationGroups } from "@/lib/class-groups";
import { getPublicSettings } from "@/lib/settings";
import { formatUgandaDate, formatUgandaShortTime, formatUgandaTime } from "@/lib/date-time";
import { hasSubAdminPermission, canOverseePrivateConversations } from "@/lib/messaging";
import OversightNotice from "../OversightNotice";
import ModerateAttachmentAction from "./ModerateAttachmentAction";

export const dynamic = "force-dynamic";

function shortTime(date: Date) {
  return formatUgandaShortTime(date);
}

function ugandaDayKey(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kampala",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return values.year + "-" + values.month + "-" + values.day;
}

function conversationDateLabel(date: Date, todayKey: string, yesterdayKey: string) {
  const key = ugandaDayKey(date);
  if (key === todayKey) return "Today";
  if (key === yesterdayKey) return "Yesterday";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Kampala",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function conversationLabel(type: string) {
  if (type === "ANNOUNCEMENT") return "School announcement";
  if (type === "GROUP") return "Group conversation";
  return "Private chat";
}

function renderMessageContent(content: string) {
  const normalized = content.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").replace(/\\r/g, "\n");
  return normalized.split(/(https?:\/\/[^\s]+)/g).map((part, index) =>
    /^https?:\/\//i.test(part)
      ? <a key={index} href={part} target="_blank" rel="noreferrer" className="break-all font-semibold text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-900">{part}</a>
      : part
  );
}

export default async function ConversationPage({ params, searchParams }: { params: { conversationId: string }; searchParams?: { replyTo?: string; sent?: string; sendError?: string; messageQ?: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") redirect("/login");
  if (user.role === "GATEKEEPER") redirect("/gatekeeper");
  await ensureSchoolCommunicationGroups();
  const schoolBadgeSrc = (await getPublicSettings()).logo_path;
  const teacherNavigationProfile = user.role === "TEACHER"
    ? await prisma.teacherProfile.findUnique({ where: { userId: user.id }, select: { isHeadTeacher: true, classTeacherAssignment: { select: { id: true } } } })
    : null;
  const canAccessProgressions = !!teacherNavigationProfile?.isHeadTeacher || !!teacherNavigationProfile?.classTeacherAssignment;
  const canOversee = await canOverseePrivateConversations(user.id, user.role);
  const conversationId = params.conversationId;
  if (!(await canAccessConversation(user.id, conversationId))) notFound();

  const currentMembership = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    select: { clearedAt: true, postingRestrictedUntil: true, postingRestrictionReason: true },
  });
  if (!currentMembership) notFound();

  const [conversation, rawMemberships] = await Promise.all([
    prisma.conversation.findFirst({
      where: { id: conversationId, members: { some: { userId: user.id } } },
      include: {
        members: { include: { user: { select: { id: true, name: true, role: true, photoUrl: true } } } },
        messages: { where: { hiddenForUsers: { none: { userId: user.id } }, createdAt: currentMembership.clearedAt ? { gt: currentMembership.clearedAt } : undefined, content: searchParams?.messageQ ? { contains: searchParams.messageQ, mode: "insensitive" } : undefined }, orderBy: { createdAt: "desc" }, take: 100, include: { sender: { select: { id: true, name: true, role: true, photoUrl: true } }, learner: { select: { id: true, firstName: true, middleName: true, lastName: true, classLevel: true, stream: true } }, replyTo: { select: { id: true, content: true, deletedAt: true, sender: { select: { name: true } } } }, attachments: { orderBy: { createdAt: "asc" } }, deliveries: { select: { recipientId: true, deliveredAt: true, readAt: true } }, reactions: { select: { userId: true, emoji: true } }, announcementRevisions: { orderBy: { createdAt: "desc" }, include: { editor: { select: { name: true } } } }, announcementAcknowledgements: { where: { userId: user.id }, select: { id: true } }, _count: { select: { announcementAcknowledgements: true } } } },
      },
    }),
    prisma.conversationMember.findMany({
      where: { userId: user.id, hiddenAt: null },
      include: {
        conversation: {
          include: {
            members: { include: { user: { select: { id: true, name: true, role: true, photoUrl: true } } } },
            messages: { where: { hiddenForUsers: { none: { userId: user.id } } }, orderBy: { createdAt: "desc" }, take: 20, include: { sender: { select: { name: true, photoUrl: true } } } },
          },
        },
      },
      orderBy: { conversation: { updatedAt: "desc" } },
    }),
  ]);
  if (!conversation) notFound();

  // Keep the conversation sidebar limited to chats this account can still
  // access under current private-recipient rules.
  const memberships = (await Promise.all(rawMemberships.map(async (membership) => ({
    membership,
    allowed: await canAccessConversation(user.id, membership.conversationId),
  })))).filter((item) => item.allowed).map((item) => item.membership);

  const contactCandidates = await prisma.user.findMany({
    where: {
      status: "ACTIVE",
      id: { not: user.id },
      role: { in: ["ADMIN", "TEACHER", "PARENT", "BURSAR", "GATEKEEPER", "OTHER_STAFF", "SUB_ADMIN"] },
    },
    select: { id: true, name: true, role: true, photoUrl: true, teacherProfile: { select: { isHeadTeacher: true } } },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
  const staffContacts = (await Promise.all(contactCandidates.map(async (contact) =>
    await canMessageUser(user.id, contact.id) ? contact : null
  ))).filter((contact): contact is NonNullable<typeof contact> => Boolean(contact));

  const forwardCandidates = await prisma.user.findMany({
    where: {
      status: "ACTIVE",
      id: { not: user.id },
      role: { in: ["ADMIN", "TEACHER", "PARENT", "BURSAR", "GATEKEEPER", "OTHER_STAFF", "SUB_ADMIN"] },
    },
    select: { id: true, name: true, role: true, photoUrl: true },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
  const forwardContacts = (await Promise.all(forwardCandidates.map(async (contact) =>
    await canMessageUser(user.id, contact.id) ? contact : null
  ))).filter((contact): contact is NonNullable<typeof contact> => Boolean(contact));

  const canManageGroup = conversation.type === "GROUP" && !conversation.systemGroupKey && (user.role === "ADMIN" || conversation.createdById === user.id || teacherNavigationProfile?.isHeadTeacher === true || (user.role === "SUB_ADMIN" && await hasSubAdminPermission(user.id, "manage_groups")));
  const canLeaveGroup = conversation.type === "GROUP" && !conversation.systemGroupKey;
  const groupContacts = canManageGroup ? (await Promise.all(contactCandidates.map(async (candidate) =>
    candidate.role === "OTHER_STAFF" || await canAddUserToGroup(user.id, candidate.id) ? candidate : null
  ))).filter((candidate): candidate is NonNullable<typeof candidate> => Boolean(candidate)) : [];
  const availableGroupContacts = groupContacts.filter((candidate) => !conversation.members.some((member) => member.userId === candidate.id));
  const infoMembers = conversation.members.map((member) => ({ id: member.userId, name: member.user.name, role: member.user.role, photoUrl: member.user.photoUrl, isCreator: member.userId === conversation.createdById, postingRestrictedUntil: member.postingRestrictedUntil?.toISOString() ?? null, postingRestrictedById: member.postingRestrictedById }));
  const canModerateGroup = conversation.type === "GROUP" && (user.role === "ADMIN" || teacherNavigationProfile?.isHeadTeacher === true || (user.role === "SUB_ADMIN" && await hasSubAdminPermission(user.id, "moderate_messages")));
  const canModerateAttachments = user.role === "ADMIN" || (user.role === "SUB_ADMIN" && await hasSubAdminPermission(user.id, "moderate_attachments"));
  const canPublishAnnouncements = user.role === "ADMIN" || teacherNavigationProfile?.isHeadTeacher === true || (user.role === "SUB_ADMIN" && await hasSubAdminPermission(user.id, "publish_announcements"));
  const hasOfficialAnnouncements = conversation.type === "GROUP" && (await prisma.conversationMessage.count({ where: { conversationId, kind: "ANNOUNCEMENT" } })) > 0;
  const activeRestrictions = conversation.type === "GROUP" ? conversation.members.filter((member) => member.postingRestrictedUntil && member.postingRestrictedUntil > new Date()) : [];
  const otherMembers = conversation.members.filter((member) => member.userId !== user.id);
  const title = conversation.type === "DIRECT"
    ? (otherMembers[0]?.user.name ?? "Private conversation")
    : (conversation.title ?? "School group");
  let parentLearnerContext: { parentName: string; parentId: string; phone: string | null; learners: { id: string; name: string; className: string }[] } | null = null;
  if (conversation.type === "DIRECT" && otherMembers.length === 1) {
    const otherMember = otherMembers[0];
    const parentUserId = user.role === "PARENT"
      ? user.id
      : otherMember.user.role === "PARENT" ? otherMember.userId : null;
    const staffUserId = user.role === "PARENT" ? otherMember.userId : user.id;

    if (parentUserId && (user.role === "PARENT" || ["ADMIN", "TEACHER"].includes(user.role))) {
      const guardian = await prisma.guardianProfile.findUnique({
        where: { userId: parentUserId },
        select: {
          id: true,
          phone: true,
          learners: {
            select: {
              learner: {
                select: {
                  id: true,
                  firstName: true,
                  middleName: true,
                  lastName: true,
                  classLevel: true,
                  stream: true,
                  motherPhone: true,
                  fatherPhone: true,
                },
              },
            },
          },
        },
      });

      let relevantLearners = guardian?.learners.map(({ learner }) => learner) ?? [];
      if (user.role === "TEACHER") {
        const teacher = await prisma.teacherProfile.findUnique({
          where: { userId: staffUserId },
          include: { classTeacherAssignment: true, subjectAssignments: true },
        });
        if (teacher && !teacher.isHeadTeacher) {
          relevantLearners = relevantLearners.filter((learner) => {
            const classMatch = teacher.classTeacherAssignment?.classLevel === learner.classLevel
              && (!teacher.classTeacherAssignment.stream || teacher.classTeacherAssignment.stream === learner.stream);
            const subjectMatch = teacher.subjectAssignments.some((assignment) =>
              assignment.classLevel === learner.classLevel && (!assignment.stream || assignment.stream === learner.stream)
            );
            return classMatch || subjectMatch;
          });
        }
      }

      if (guardian && relevantLearners.length) {
        const phone = guardian.phone || relevantLearners.find((learner) => learner.motherPhone || learner.fatherPhone)?.motherPhone
          || relevantLearners.find((learner) => learner.fatherPhone)?.fatherPhone || null;
        parentLearnerContext = {
          parentName: otherMember.user.role === "PARENT" ? otherMember.user.name : user.name,
          parentId: guardian.id,
          phone,
          learners: relevantLearners.map((learner) => ({
            id: learner.id,
            name: [learner.firstName, learner.middleName, learner.lastName].filter(Boolean).join(" "),
            className: learner.classLevel + (learner.stream ? " " + learner.stream : ""),
          })),
        };
      }
    }
  }

  const messages = [...conversation.messages].reverse();
  const todayKey = ugandaDayKey(new Date());
  const yesterdayKey = ugandaDayKey(new Date(Date.now() - 24 * 60 * 60 * 1000));
  const selectableMessages = messages
    .filter((message) => !message.deletedAt && (message.senderId === user.id || user.role === "ADMIN"))
    .map((message) => ({
      id: message.id,
      label: `${message.sender.name} · ${formatUgandaDate(message.createdAt)}`,
      preview: message.content.length > 100 ? message.content.slice(0, 100) + "…" : message.content,
    }));
  const canPost = await canPostToConversation(user.id, conversationId);
  const replyTarget = searchParams?.replyTo
    ? await prisma.conversationMessage.findFirst({
        where: { id: searchParams.replyTo, conversationId, deletedAt: null, hiddenForUsers: { none: { userId: user.id } } },
        select: { id: true, content: true, sender: { select: { name: true } } },
      })
    : null;

  const chatList = await Promise.all(memberships.map(async (membership) => {
    const item = membership.conversation;
    const latest = item.messages.find((message) => !membership.clearedAt || message.createdAt > membership.clearedAt);
    const unread = await prisma.conversationMessage.count({
      where: {
        conversationId: item.id,
        senderId: { not: user.id },
        hiddenForUsers: { none: { userId: user.id } },
        createdAt: { gt: membership.lastReadAt ?? membership.joinedAt },
      },
    });
    const others = item.members.filter((member) => member.userId !== user.id);
    const itemTitle = item.type === "DIRECT"
      ? (others[0]?.user.name ?? "Private conversation")
      : (item.title ?? "School group");
    return {
      id: item.id,
      type: item.type,
      title: itemTitle,
      avatar: item.type === "DIRECT" ? (others[0]?.user ?? null) : null,
      latestText: latest ? (latest.deletedAt ? "This message was deleted" : latest.content.length > 75 ? latest.content.slice(0, 75) + "…" : latest.content) : "No messages yet",
      latestSender: latest?.sender.name ?? "",
      latestTime: item.updatedAt,
      unread,
    };
  }));

  return (
    <main className="mx-auto flex h-[100dvh] min-h-[560px] w-full max-w-[1600px] flex-col overflow-hidden bg-[#f8f7f4] px-0 py-0 sm:h-[100dvh] sm:px-3 sm:py-3 lg:px-5 lg:py-5">
      <LiveMessagingUpdates conversationId={conversationId} intervalMs={5000} />
      <MarkConversationRead conversationId={conversationId} />

      <section className="flex min-h-0 flex-1 overflow-hidden border-y border-slate-200 bg-white shadow-sm sm:rounded-[26px] sm:border">
        {/* Desktop chat list: only the signed-in user's own memberships are queried. */}
        <aside className="hidden w-[320px] shrink-0 flex-col border-r border-slate-200/80 bg-[#fbfdfc] lg:flex xl:w-[360px]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1E40AF]">School messages</p>
              <h1 className="mt-1 text-xl font-bold text-slate-900">Chats</h1>
            </div>
            <Link href="/messages" className="rounded-full bg-blue-50 px-3 py-2 text-xs font-semibold text-[#1E40AF] hover:bg-blue-100">＋ New chat</Link>
          </div>
          <div className="border-b border-slate-100 px-4 py-3">
            <div className="rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-500">Recent conversations</div>
          </div>
          <nav aria-label="Your conversations" className="min-h-0 flex-1 overflow-y-auto">
            {chatList.length ? chatList.map((item) => (
              <Link key={item.id} href={`/messages/${item.id}`} aria-current={item.id === conversationId ? "page" : undefined} className={`flex min-h-[82px] items-center gap-3 border-b border-slate-100 px-4 py-3 transition hover:bg-slate-50 ${item.id === conversationId ? "bg-blue-50/80" : "bg-white"}`}>
                {item.type === "DIRECT" && item.avatar ? <UserAvatar name={item.avatar.name} role={item.avatar.role} photoUrl={item.avatar.photoUrl} size={44} /> : item.type === "ANNOUNCEMENT" ? <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-800">!</div> : <img src={schoolBadgeSrc} alt="School badge" className="h-11 w-11 shrink-0 rounded-full border border-slate-200 bg-white object-contain p-1" />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.title}</p>
                    <time className="shrink-0 text-[10px] text-slate-400">{shortTime(item.latestTime)}</time>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">{item.latestSender ? `${item.latestSender}: ` : ""}{item.latestText}</p>
                  <p className="mt-1 text-[10px] text-slate-400">{conversationLabel(item.type)}</p>
                </div>
                {item.unread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-bold text-white">{item.unread}</span>}
              </Link>
            )) : <p className="px-5 py-8 text-center text-sm text-slate-500">Your chats will appear here.</p>}
          </nav>
          <div className="border-t border-slate-100 px-3 py-2">
            <details>
              <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between rounded-lg px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                <span>Start a new chat</span>
                <span className="text-[10px] font-medium text-slate-400">{staffContacts.length} available</span>
              </summary>
              <div className="mt-1 max-h-52 space-y-1 overflow-y-auto">
                {staffContacts.map((contact) => (
                  <form key={contact.id} action={openDirectConversationAction}>
                    <input type="hidden" name="receiverId" value={contact.id} />
                    <button className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left hover:bg-blue-50">
                      <UserAvatar name={contact.name} role={contact.role} photoUrl={contact.photoUrl} size={32} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-slate-800">{contact.name}</span>
                        <span className="block text-[10px] text-slate-400">{contact.teacherProfile?.isHeadTeacher ? "HEAD TEACHER" : contact.role.replace("_", " ")}</span>
                      </span>
                      <span className="text-xs text-[#1E40AF]">Chat</span>
                    </button>
                  </form>
                ))}
                {!staffContacts.length && <p className="px-2 py-3 text-xs text-slate-400">No staff contacts available.</p>}
              </div>
            </details>
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-slate-200 p-3">
            <Link href="/messages?view=contacts" className="rounded-xl border border-slate-200 px-2 py-2.5 text-center text-xs font-semibold text-slate-700 hover:border-blue-200 hover:bg-blue-50">Contacts</Link>
            <Link href="/messages?view=groups" className="rounded-xl border border-slate-200 px-2 py-2.5 text-center text-xs font-semibold text-slate-700 hover:border-blue-200 hover:bg-blue-50">Groups</Link>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col bg-[#f5f7f6]">
          <header className="flex min-h-[68px] items-center gap-2 border-b border-slate-200/80 bg-white/95 px-2 py-2 shadow-[0_1px_8px_rgba(15,23,42,0.035)] sm:gap-3 sm:px-5">
            <MessagesNavigation role={user.role as "ADMIN" | "TEACHER" | "PARENT" | "BURSAR" | "GATEKEEPER" | "OTHER_STAFF" | "SUB_ADMIN"} canAccessProgressions={canAccessProgressions} canOversee={canOversee} />
            <Link href="/messages" aria-label="Back to messages" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl text-slate-600 hover:bg-slate-100 lg:hidden">‹</Link>
            {conversation.type === "DIRECT" && otherMembers[0]?.user ? <UserAvatar name={otherMembers[0].user.name} role={otherMembers[0].user.role} photoUrl={otherMembers[0].user.photoUrl} size={44} /> : conversation.type === "ANNOUNCEMENT" ? <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-800">!</div> : <img src={schoolBadgeSrc} alt="School badge" className="h-11 w-11 shrink-0 rounded-full border border-slate-200 bg-white object-contain p-1" />}
            <div className="min-w-0 flex-1">
              <h2 className="break-words text-sm font-bold leading-snug text-slate-900 sm:text-base">{title}</h2>
              <p className="break-words text-xs leading-snug text-slate-500">
                {conversation.type === "DIRECT" ? "Private chat" : `${otherMembers.length + 1} members · ${conversation.type === "ANNOUNCEMENT" ? "School announcement" : "Group chat"}`}
              </p>
              {parentLearnerContext && (
                <details className="mt-1 max-w-full">
                  <summary className="w-fit cursor-pointer list-none text-[11px] font-semibold text-indigo-700 underline decoration-dotted underline-offset-2 [&::-webkit-details-marker]:hidden">
                    Parent & learner details · {parentLearnerContext.learners.length}
                  </summary>
                  <div className="mt-2 space-y-1 rounded-xl bg-slate-50 px-3 py-2 text-[11px] leading-snug text-slate-600">
                    <p className="font-semibold text-slate-700">Parent: {user.role === "ADMIN" ? <Link href={`/admin/parents/${parentLearnerContext.parentId}`} className="text-indigo-700 underline decoration-dotted underline-offset-2 hover:text-indigo-900">{parentLearnerContext.parentName}</Link> : parentLearnerContext.parentName}{parentLearnerContext.phone ? ` · ${parentLearnerContext.phone}` : ""}</p>
                    {parentLearnerContext.learners.map((learner) => (
                      <p key={learner.id}>Learner: {user.role === "ADMIN" ? <Link href={`/admin/learners/${learner.id}`} className="font-semibold text-indigo-700 underline decoration-dotted underline-offset-2 hover:text-indigo-900">{learner.name}</Link> : user.role === "TEACHER" ? <Link href={`/teacher/learners/${learner.id}`} className="font-semibold text-indigo-700 underline decoration-dotted underline-offset-2 hover:text-indigo-900">{learner.name}</Link> : <Link href={`/parent#learner-${learner.id}`} className="font-semibold text-indigo-700 underline decoration-dotted underline-offset-2">{learner.name}</Link>} · Class: {learner.className}</p>
                    ))}
                  </div>
                </details>
              )}
            </div>
            <ConversationInfoPanel conversationId={conversationId} title={title} isGroup={conversation.type === "GROUP"} members={infoMembers} availableUsers={availableGroupContacts} canManage={canManageGroup} canModerate={canModerateGroup} isAdmin={user.role === "ADMIN"} canLeaveGroup={canLeaveGroup} currentUserId={user.id} />
            <ConversationMoreMenu conversationId={conversationId} isAdmin={user.role === "ADMIN"} isGroup={conversation.type === "GROUP"} canManageGroup={canManageGroup} isSystemManaged={Boolean(conversation.systemGroupKey)} currentTitle={title} hasOfficialAnnouncements={hasOfficialAnnouncements} selectableMessages={selectableMessages} />
          </header>

          {canPublishAnnouncements && conversation.type === "GROUP" && (
            <details className="border-b border-amber-200 bg-amber-50/90 px-3 py-3 sm:px-5">
              <summary className="cursor-pointer text-xs font-bold text-amber-950">Publish an official announcement</summary>
              <form action={createSchoolAnnouncementAction} className="mt-3 grid gap-2 sm:grid-cols-2">
                <input type="hidden" name="currentConversationId" value={conversation.id} />
                <input name="title" required maxLength={100} placeholder="Announcement title" className="min-h-10 rounded-lg border border-amber-200 bg-white px-3 text-sm" />
                <select name="audience" defaultValue="this" className="min-h-10 rounded-lg border border-amber-200 bg-white px-3 text-sm">
                  <option value="this">This group only</option>
                  <option value="school">Whole school · School Community</option>
                </select>
                <textarea name="content" required maxLength={4000} rows={3} placeholder="Write the official announcement…" className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm sm:col-span-2" />
                <label className="flex items-center gap-2 text-xs text-slate-700 sm:col-span-2"><input type="checkbox" name="requiresAcknowledgement" className="h-4 w-4" /> Require acknowledgement from recipients</label>
                <button type="submit" className="min-h-10 rounded-lg bg-amber-700 px-4 text-xs font-bold text-white sm:col-span-2">Publish to selected audience</button>
              </form>
            </details>
          )}

          <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2 sm:px-5">
            <ConversationMessageSearch conversationId={conversationId} initialQuery={searchParams?.messageQ ?? ""} />
          </div>

          <div className="chat-scroll min-h-0 flex-1 space-y-3 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_rgba(255,255,255,0.82),_transparent_58%),linear-gradient(135deg,#f2eee6_0%,#eee9df_52%,#f4f0e8_100%)] px-3 py-5 sm:px-6 sm:py-7">
            {searchParams?.sent === "1" && (
              <div role="status" className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-[#1E3A8A]">Message sent.</div>
            )}
            {searchParams?.sendError && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {searchParams.sendError === "not-allowed"
                  ? "You do not have permission to send messages in this conversation."
                  : searchParams.sendError === "reply-missing"
                    ? "The message you are replying to is no longer available. Please try again."
                    : searchParams.sendError === "empty"
                      ? "Please type a message before sending."
                      : "Your message could not be sent. Please try again."}
              </div>
            )}
            {activeRestrictions.map((member) => <div key={member.userId} role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">A temporary group posting restriction is active for {member.user.name} until {member.postingRestrictedUntil ? formatUgandaTime(member.postingRestrictedUntil) : ""}. Private messages are unaffected.</div>)}
            {messages.length ? messages.map((message, index) => {
              const own = message.senderId === user.id;
              const recipients = conversation.members.filter((member) => member.userId !== message.senderId);
              const readCount = recipients.filter((member) => message.deliveries.some((receipt) => receipt.recipientId === member.userId && receipt.readAt)).length;
              const deliveredCount = recipients.filter((member) => message.deliveries.some((receipt) => receipt.recipientId === member.userId && receipt.deliveredAt)).length;
              const allRecipientsRead = recipients.length > 0 && readCount === recipients.length;
              const allRecipientsDelivered = recipients.length > 0 && deliveredCount === recipients.length;
              const currentDay = ugandaDayKey(message.createdAt);
              const previousDay = index > 0 ? ugandaDayKey(messages[index - 1].createdAt) : null;
              return (
                <div key={message.id}>
                  {currentDay !== previousDay && (
                    <div className="my-4 flex justify-center" aria-label={conversationDateLabel(message.createdAt, todayKey, yesterdayKey)}>
                      <span className="rounded-full bg-white/75 px-3 py-1 text-[10px] font-medium tracking-wide text-slate-500 shadow-sm">
                        {conversationDateLabel(message.createdAt, todayKey, yesterdayKey)}
                      </span>
                    </div>
                  )}
                  <div className={`flex items-end gap-2 ${own ? "flex-row-reverse justify-start" : "justify-start"}`}>
                  <UserAvatar name={message.sender.name} role={message.sender.role} photoUrl={message.sender.photoUrl} size={32} className="mb-1 border-white shadow-sm" />
                  <div data-message-bubble="true" className={`group w-fit min-w-0 max-w-[min(78%,28rem)] rounded-[18px] px-3 py-2 shadow-[0_2px_5px_rgba(15,23,42,0.07)] sm:max-w-[min(75%,36rem)] ${own ? "rounded-br-[7px] bg-[#e5edff] text-slate-800" : "rounded-bl-[7px] border border-white/90 bg-white text-slate-800"}`}>
                    {(!own || conversation.type !== "DIRECT") && <p className="mb-1 text-[11px] font-bold text-[#1E3A8A]">{message.sender.name}</p>}
                    {message.kind === "ANNOUNCEMENT" && <p className="mb-1 rounded-md bg-amber-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-900">Official announcement · {message.announcementTitle || "School update"}</p>}
                     {message.learner && <p className="mb-1 text-[10px] font-semibold text-indigo-700">About: {user.role === "ADMIN" ? <Link href={"/admin/learners/" + message.learner.id} className="underline underline-offset-2">{[message.learner.firstName, message.learner.middleName, message.learner.lastName].filter(Boolean).join(" ")} · {message.learner.classLevel}{message.learner.stream ? " " + message.learner.stream : ""}</Link> : user.role === "TEACHER" ? <Link href={"/teacher/learners/" + message.learner.id} className="underline underline-offset-2">{[message.learner.firstName, message.learner.middleName, message.learner.lastName].filter(Boolean).join(" ")} · {message.learner.classLevel}{message.learner.stream ? " " + message.learner.stream : ""}</Link> : <>{[message.learner.firstName, message.learner.middleName, message.learner.lastName].filter(Boolean).join(" ")} · {message.learner.classLevel}{message.learner.stream ? " " + message.learner.stream : ""}</>}</p>}
                    {message.replyTo && (
                      <div className={`mb-2 rounded-lg border-l-2 px-2.5 py-1.5 text-[11px] ${own ? "border-blue-600 bg-blue-100 text-slate-700" : "border-blue-400 bg-slate-50 text-slate-600"}`}>
                        <p className="font-semibold">Reply to {message.replyTo.sender.name}</p>
                        <p className="mt-0.5 line-clamp-2">{message.replyTo.deletedAt ? "This message was deleted" : message.replyTo.content}</p>
                      </div>
                    )}
                    {message.deletedAt ? <p className="text-sm italic text-slate-500">This message was deleted</p> : (
                      <>
                        <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.55]">{renderMessageContent(message.content)}</p>
                        {message.attachments.map((attachment) => {
                          const expired = Boolean(attachment.deletedAt) || attachment.expiresAt <= new Date();
                          const href = "/api/messages/attachments/" + attachment.id;
                          const sizeLabel = attachment.sizeBytes < 1024 * 1024
                            ? Math.max(1, Math.round(attachment.sizeBytes / 1024)) + " KB"
                            : (attachment.sizeBytes / (1024 * 1024)).toFixed(1) + " MB";
                          return (
                            <div key={attachment.id} className="mt-2 max-w-full">
                              {expired ? (
                                <div className="max-w-[280px] rounded-xl border border-slate-200 bg-white/80 p-2.5">
                                  <p className="break-words text-xs font-medium text-slate-500">{attachment.deletedAt ? "Unavailable to participants" : "Expired"} · {attachment.originalName}</p>
                                  {!attachment.deletedAt && <form action={requestAttachmentReshareAction} className="mt-2">
                                    <input type="hidden" name="attachmentId" value={attachment.id} />
                                    <button className="min-h-8 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">Request again</button>
                                  </form>}
                                </div>
                              ) : attachment.mimeType.startsWith("audio/") ? (
                                <VoiceMessagePlayer src={href} />
                              ) : attachment.mimeType.startsWith("image/") ? (
                                <a href={href} target="_blank" rel="noreferrer" className="inline-block max-w-full">
                                  <img src={href} alt={attachment.originalName} className="max-h-52 max-w-[min(280px,68vw)] rounded-xl object-contain" />
                                </a>
                              ) : (
                                <a href={href} download className="flex min-h-14 max-w-[300px] items-center gap-3 rounded-xl border border-slate-200 bg-white/90 px-3 py-2 hover:bg-white">
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-lg" aria-hidden="true">▤</span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block break-words text-xs font-semibold text-slate-800">{attachment.originalName}</span>
                                    <span className="mt-0.5 block text-[10px] text-slate-400">{sizeLabel} · Private file</span>
                                  </span>
                                  <span className="shrink-0 text-xs font-semibold text-[#1E40AF]">↓</span>
                                </a>
                              )}
                              {canModerateAttachments && !expired && <ModerateAttachmentAction attachmentId={attachment.id} />}
                            </div>
                          );
                        })}
                      </>
                    )}
                    {!message.deletedAt && <MessageReactions messageId={message.id} reactions={message.reactions} currentUserId={user.id} />}
                    {message.kind === "ANNOUNCEMENT" && message.requiresAcknowledgement && !message.deletedAt && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {message.senderId !== user.id && <form action={acknowledgeAnnouncementAction}>
                          <input type="hidden" name="messageId" value={message.id} />
                          <button type="submit" disabled={message.announcementAcknowledgements.length > 0} className="min-h-8 rounded-full border border-emerald-200 px-3 text-[10px] font-semibold text-emerald-800 disabled:bg-emerald-50 disabled:text-emerald-700">
                            {message.announcementAcknowledgements.length > 0 ? "✓ Acknowledged" : "Acknowledge"}
                          </button>
                        </form>}
                        {(message.senderId === user.id || user.role === "ADMIN" || teacherNavigationProfile?.isHeadTeacher === true) && <span className="text-[10px] text-slate-500">{message._count.announcementAcknowledgements} / {Math.max(0, recipients.length)} acknowledgements</span>}
                      </div>
                    )}
                    <div className="mt-1.5 flex items-center justify-end gap-1.5 text-[10px] font-medium text-slate-500/80">
                      {message.editedAt && <span className="italic">Edited</span>}<time>{shortTime(message.createdAt)}</time>
                      {own && <span
                        aria-label={allRecipientsRead ? "Read by all recipients" : allRecipientsDelivered ? "Delivered to all recipients" : "Sent"}
                        title={allRecipientsRead ? "Read by all recipients" : allRecipientsDelivered ? "Delivered to all recipients" : "Sent"}
                        className={allRecipientsRead ? "font-bold tracking-[-2px] text-sky-600" : "font-bold tracking-[-2px] text-slate-500"}
                      >{allRecipientsDelivered ? "✓✓" : "✓"}</span>}
                    </div>
                    {!message.deletedAt && (
                      <div className="hidden">
                        <MessageMoreMenu
                          messageId={message.id}
                          conversationId={conversationId}
                          content={message.content}
                          canReply={canPost}
                          contacts={forwardContacts}
                          canDeleteForEveryone={own || user.role === "ADMIN"}
                          isAnnouncement={message.kind === "ANNOUNCEMENT" || conversation.type === "ANNOUNCEMENT"}
                          canEditAnnouncement={canPublishAnnouncements && (user.role !== "SUB_ADMIN" || message.senderId === user.id)}
                          announcementTitle={message.announcementTitle ?? conversation.title ?? "School announcement"}
                          editHistory={message.announcementRevisions.map((revision) => ({ id: revision.id, previousTitle: revision.previousTitle, previousContent: revision.previousContent, createdAt: revision.createdAt.toISOString(), editorName: revision.editor.name }))}
                        />
                      </div>
                    )}
                  </div>
                  </div>
                </div>
              );
            }) : <div className="mx-auto mt-12 max-w-sm rounded-2xl border border-slate-200 bg-white/90 px-5 py-6 text-center shadow-sm"><p className="text-sm font-semibold text-slate-700">This chat is ready</p><p className="mt-1 text-xs text-slate-500">Write a message to start the conversation.</p></div>}
            <VoiceUploadBubble />
            <ChatScrollManager latestMessageId={messages[messages.length - 1]?.id ?? ""} />
          </div>

          {canPost ? (
            <form id="composer" action={sendConversationMessageAction} className="shrink-0 border-t border-slate-200/80 bg-[#f7f8fc] p-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-3">
              <input type="hidden" name="conversationId" value={conversationId} />
              {replyTarget && <>
                <input type="hidden" name="replyToId" value={replyTarget.id} />
                <div className="mb-3 flex items-start justify-between gap-3 rounded-xl border-l-4 border-[#1E40AF] bg-blue-50 px-3 py-2.5">
                  <div className="min-w-0"><p className="text-xs font-semibold text-[#1E3A8A]">Replying to {replyTarget.sender.name}</p><p className="mt-1 line-clamp-2 text-xs text-slate-600">{replyTarget.content}</p></div>
                  <Link href={`/messages/${conversationId}#composer`} className="shrink-0 text-xs font-semibold text-slate-500 hover:text-slate-800">Cancel</Link>
                </div>
              </>}
              {user.role === "PARENT" && parentLearnerContext?.learners.length ? <MessageLearnerPicker learners={parentLearnerContext.learners} /> : null}
              <div className="flex items-center gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-1 rounded-full border border-slate-200/70 bg-white px-2 py-1.5 shadow-sm transition focus-within:border-slate-300">
                  <MessageTextInput conversationId={conversationId} replyToId={replyTarget?.id ?? null} sendError={searchParams?.sendError} sent={searchParams?.sent === "1"} />
                </div>
              </div>
            </form>
          ) : (
            <div className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500">{conversation.type === "ANNOUNCEMENT" ? "This announcement is read-only for recipients." : currentMembership.postingRestrictedUntil && currentMembership.postingRestrictedUntil > new Date() ? "Posting in this group is temporarily restricted until " + formatUgandaTime(currentMembership.postingRestrictedUntil) + ". Private messaging is still available." : "You cannot send messages in this conversation."}</div>
          )}
        </div>
      </section>
    </main>
  );
}
