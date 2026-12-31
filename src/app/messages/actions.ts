"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { canAddUserToGroup, canMessageUser, createDirectConversationMessage, hasSubAdminPermission, canOverseePrivateConversations } from "@/lib/messaging";
import { ensureSchoolCommunicationGroups } from "@/lib/class-groups";
import { canAccessConversation, canPostToConversation } from "@/lib/conversations";
import { sendNotification } from "@/lib/notifications";
import { formatUgandaTime } from "@/lib/date-time";
import { deleteMessageAttachments } from "@/lib/message-attachment-cleanup";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const MAX_MESSAGE_LENGTH = 4000;
const MAX_GROUP_MEMBERS = 50;



async function canModerateGroupConversation(userId: string, role: string): Promise<boolean> {
  if (role === "ADMIN") return true;
  if (role === "SUB_ADMIN") return hasSubAdminPermission(userId, "moderate_messages");
  return canOverseePrivateConversations(userId, role);
}

async function canManageGroupConversation(userId: string, role: string, creatorId: string): Promise<boolean> {
  if (role === "ADMIN" || creatorId === userId) return true;
  if (role === "SUB_ADMIN") return hasSubAdminPermission(userId, "manage_groups");
  return canOverseePrivateConversations(userId, role);
}

async function isAnnouncementPublisher(userId: string, role: string): Promise<boolean> {
  if (role === "ADMIN") return true;
  if (role === "SUB_ADMIN") return hasSubAdminPermission(userId, "publish_announcements");
  return canOverseePrivateConversations(userId, role);
}

/** Open or create a permitted direct conversation without forcing a first message. */
export async function openDirectConversationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") redirect("/login");

  const receiverId = String(formData.get("receiverId") || "");
  if (!receiverId || !(await canMessageUser(user.id, receiverId))) {
    redirect("/messages?startError=not-allowed");
  }

  const directKey = [user.id, receiverId].sort().join(":");
  try {
    const conversation = await prisma.conversation.upsert({
      where: { directKey },
      update: {},
      create: {
        type: "DIRECT",
        directKey,
        createdById: user.id,
        members: { create: [{ userId: user.id }, { userId: receiverId }] },
      },
      select: { id: true },
    });

    await prisma.conversationMember.createMany({
      data: [
        { conversationId: conversation.id, userId: user.id },
        { conversationId: conversation.id, userId: receiverId },
      ],
      skipDuplicates: true,
    });
    await prisma.conversationMember.updateMany({
      where: { conversationId: conversation.id, userId: { in: [user.id, receiverId] } },
      data: { hiddenAt: null },
    });
    const memberCount = await prisma.conversationMember.count({
      where: { conversationId: conversation.id, userId: { in: [user.id, receiverId] } },
    });
    if (memberCount !== 2) throw new Error("Could not establish direct conversation membership.");

    revalidatePath("/messages");
    redirect("/messages/" + conversation.id);
  } catch (error) {
    if (error instanceof Error && "digest" in error && String((error as Error & { digest?: string }).digest).startsWith("NEXT_REDIRECT")) throw error;
    console.error("Could not open direct conversation", error);
    redirect("/messages?startError=failed");
  }
}

/** Create or reuse a private conversation and send its first message. */
export async function startDirectConversationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") redirect("/login");

  const receiverId = String(formData.get("receiverId") || "");
  const content = String(formData.get("content") || "").trim();
  if (!receiverId || !content || content.length > MAX_MESSAGE_LENGTH) {
    redirect("/messages?startError=invalid");
  }

  let conversationId: string | null = null;
  try {
    conversationId = await createDirectConversationMessage(user.id, receiverId, content);
  } catch (error) {
    console.error("Could not start direct conversation", error);
    redirect("/messages?startError=failed");
  }

  if (!conversationId) redirect("/messages?startError=not-allowed");
  revalidatePath("/messages");
  revalidatePath("/parent");
  revalidatePath("/teacher");
  revalidatePath("/admin");
  revalidatePath("/bursar");
  redirect(`/messages/${conversationId}`);
}



/** Temporarily restrict posting in this group only; private messaging remains available. */
export async function restrictGroupPostingAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !(await canModerateGroupConversation(user.id, user.role))) return;
  const conversationId = String(formData.get("conversationId") || "");
  const targetId = String(formData.get("targetId") || "");
  const durationMinutes = Number(formData.get("durationMinutes") || 0);
  const reason = String(formData.get("reason") || "").trim().slice(0, 300);
  if (!conversationId || !targetId || targetId === user.id || !Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 60 || !reason) return;

  const group = await prisma.conversation.findFirst({
    where: { id: conversationId, type: "GROUP", members: { some: { userId: user.id } } },
    select: { id: true, title: true, members: { where: { userId: targetId }, select: { id: true, user: { select: { id: true, name: true, role: true, status: true } } } } },
  });
  const target = group?.members[0];
  if (!group || !target || target.user.status !== "ACTIVE" || !["PARENT", "TEACHER"].includes(target.user.role)) return;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + durationMinutes * 60_000);
  await prisma.$transaction([
    prisma.conversationMember.update({
      where: { id: target.id },
      data: { postingRestrictedUntil: expiresAt, postingRestrictionReason: reason, postingRestrictedById: user.id },
    }),
    prisma.conversationModerationEvent.create({
      data: { conversationId, actorId: user.id, targetId, action: "RESTRICT", reason, durationMinutes, expiresAt },
    }),
    prisma.auditLog.create({
      data: { userId: user.id, action: "GROUP_POSTING_RESTRICTED", details: JSON.stringify({ conversationId, targetId, targetName: target.user.name, durationMinutes, expiresAt, reason }) },
    }),
  ]);
  const recipients = await prisma.conversationMember.findMany({ where: { conversationId }, select: { userId: true } });
  const notice = "A temporary group posting restriction is active for " + target.user.name + " until " + formatUgandaTime(expiresAt) + ".";
  await Promise.all(recipients.map(({ userId }) => sendNotification(userId, "Group moderation notice", notice, "/messages/" + conversationId)));
  revalidatePath("/messages");
  revalidatePath("/messages/" + conversationId);
}

/** The Admin can reverse any restriction; the moderator who applied it can reverse their own. */
export async function cancelGroupPostingRestrictionAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !(await canModerateGroupConversation(user.id, user.role))) return;
  const conversationId = String(formData.get("conversationId") || "");
  const targetId = String(formData.get("targetId") || "");
  if (!conversationId || !targetId) return;
  const group = await prisma.conversation.findFirst({
    where: { id: conversationId, type: "GROUP", members: { some: { userId: user.id } } },
    select: { id: true, title: true, members: { where: { userId: targetId }, select: { id: true, postingRestrictedById: true, postingRestrictedUntil: true, user: { select: { name: true } } } } },
  });
  const target = group?.members[0];
  if (!group || !target || !target.postingRestrictedUntil || target.postingRestrictedUntil <= new Date()) return;
  if (user.role !== "ADMIN" && target.postingRestrictedById !== user.id) return;
  await prisma.$transaction([
    prisma.conversationMember.update({
      where: { id: target.id },
      data: { postingRestrictedUntil: null, postingRestrictionReason: null, postingRestrictedById: null },
    }),
    prisma.conversationModerationEvent.create({
      data: { conversationId, actorId: user.id, targetId, action: "CANCEL", reason: "Restriction cancelled by moderator" },
    }),
    prisma.auditLog.create({
      data: { userId: user.id, action: "GROUP_POSTING_RESTRICTION_CANCELLED", details: JSON.stringify({ conversationId, targetId, targetName: target.user.name, originalExpiry: target.postingRestrictedUntil }) },
    }),
  ]);
  const recipients = await prisma.conversationMember.findMany({ where: { conversationId }, select: { userId: true } });
  const notice = "The temporary group posting restriction for " + target.user.name + " has been lifted.";
  await Promise.all(recipients.map(({ userId }) => sendNotification(userId, "Group moderation update", notice, "/messages/" + conversationId)));
  revalidatePath("/messages");
  revalidatePath("/messages/" + conversationId);
}

/** Remove a member from a managed group without deleting the group's history. */
export async function removeGroupMemberAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;
  const conversationId = String(formData.get("conversationId") || "");
  const memberId = String(formData.get("memberId") || "");
  if (!conversationId || !memberId || memberId === user.id) return;
  const group = await prisma.conversation.findFirst({
    where: { id: conversationId, type: "GROUP", systemGroupKey: null },
    include: { members: { where: { userId: memberId }, select: { id: true, userId: true, user: { select: { name: true } } } } },
  });
  if (!group || group.createdById === memberId || !group.members.length || !(await canManageGroupConversation(user.id, user.role, group.createdById))) return;
  await prisma.$transaction([
    prisma.conversationMember.delete({ where: { id: group.members[0].id } }),
    prisma.auditLog.create({ data: { userId: user.id, action: "REMOVE_GROUP_MEMBER", details: JSON.stringify({ conversationId, groupTitle: group.title, memberId, memberName: group.members[0].user.name }) } }),
  ]);
  const remaining = await prisma.conversationMember.findMany({ where: { conversationId, userId: { not: user.id } }, select: { userId: true } });
  await Promise.all(remaining.map(({ userId }) => sendNotification(userId, "Group membership updated", group.members[0].user.name + " was removed from " + (group.title ?? "the group"), "/messages/" + conversationId)));
  revalidatePath("/messages");
  revalidatePath("/messages/" + conversationId);
}

/** Leave a group while preserving the conversation and its history for remaining members. */
export async function leaveGroupConversationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;
  const conversationId = String(formData.get("conversationId") || "");
  if (!conversationId) return;
  const group = await prisma.conversation.findFirst({
    where: { id: conversationId, type: "GROUP", systemGroupKey: null, members: { some: { userId: user.id } } },
    select: { id: true, title: true },
  });
  if (!group) return;
  await prisma.$transaction([
    prisma.conversationMember.delete({ where: { conversationId_userId: { conversationId, userId: user.id } } }),
    prisma.auditLog.create({ data: { userId: user.id, action: "LEAVE_GROUP", details: JSON.stringify({ conversationId, groupTitle: group.title }) } }),
  ]);
  const remaining = await prisma.conversationMember.findMany({ where: { conversationId }, select: { userId: true } });
  await Promise.all(remaining.map(({ userId }) => sendNotification(userId, "Group membership updated", user.name + " left " + (group.title ?? "the group"), "/messages/" + conversationId)));
  revalidatePath("/messages");
  redirect("/messages");
}

/** Create a moderated group. Admins can add any active account; teachers can
 * add only recipients allowed by the existing teacher-family relationship rules. */
export async function createGroupConversationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !(user.role === "ADMIN" || user.role === "TEACHER" || (user.role === "SUB_ADMIN" && await hasSubAdminPermission(user.id, "manage_groups")))) return;

  const title = String(formData.get("title") || "").trim();
  const rawMembers = formData.getAll("memberIds").map((value) => String(value));
  const memberIds = [...new Set(rawMembers.filter(Boolean).filter((id) => id !== user.id))];
  if (!title || title.length > 100 || memberIds.length < 2 || memberIds.length >= MAX_GROUP_MEMBERS) return;

  const allowed = await Promise.all(memberIds.map((id) => canAddUserToGroup(user.id, id)));
  if (allowed.some((value) => !value)) return;

  try {
    const conversation = await prisma.conversation.create({
      data: {
        type: "GROUP",
        title,
        createdById: user.id,
        members: {
          create: [{ userId: user.id }, ...memberIds.map((id) => ({ userId: id }))],
        },
      },
      select: { id: true },
    });
    await Promise.all(memberIds.map((id) =>
      sendNotification(id, "Added to a school group", title, `/messages/${conversation.id}`)
    ));
    revalidatePath("/messages");
    redirect(`/messages/${conversation.id}`);
  } catch (error) {
    if (error instanceof Error && "digest" in error && String((error as Error & { digest?: string }).digest).startsWith("NEXT_REDIRECT")) throw error;
    console.error("Could not create group conversation", error);
  }
}

/** Admin can add active accounts, including Other Staff, to an existing group. */
export async function addGroupMembersAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const conversationId = String(formData.get("conversationId") || "");
  const memberIds = [...new Set(formData.getAll("memberIds").map((value) => String(value)).filter(Boolean))]
    .filter((id) => id !== user.id);
  if (!conversationId || !memberIds.length || memberIds.length > MAX_GROUP_MEMBERS) return;

  const group = await prisma.conversation.findFirst({
    where: { id: conversationId, type: "GROUP" },
    select: { id: true, title: true, createdById: true, systemGroupKey: true, members: { select: { userId: true } } },
  });
  if (!group || group.systemGroupKey !== null || !(await canManageGroupConversation(user.id, user.role, group.createdById))) return;

  const existingIds = new Set(group.members.map((member) => member.userId));
  const newIds = memberIds.filter((id) => !existingIds.has(id));
  if (!newIds.length || group.members.length + newIds.length > MAX_GROUP_MEMBERS) return;

  const activeUsers = await prisma.user.findMany({
    where: { id: { in: newIds }, status: "ACTIVE", role: { not: "LEARNER" } },
    select: { id: true, name: true, role: true },
  });
  if (activeUsers.length !== newIds.length) return;
  const allowed = await Promise.all(activeUsers.map(async ({ id, role }) =>
    role === "OTHER_STAFF" || await canAddUserToGroup(user.id, id)
  ));
  if (allowed.some((value) => !value)) return;

  await prisma.$transaction(async (tx) => {
    await tx.conversationMember.createMany({
      data: activeUsers.map(({ id }) => ({ conversationId, userId: id })),
      skipDuplicates: true,
    });
    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: "ADD_GROUP_MEMBERS",
        details: JSON.stringify({
          conversationId,
          groupTitle: group.title,
          members: activeUsers.map(({ id, name, role }) => ({ id, name, role })),
        }),
      },
    });
    await tx.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
  });

  await Promise.all(activeUsers.map(({ id }) =>
    sendNotification(id, "Added to a school group", group.title ?? "School group", "/messages/" + conversationId)
  ));
  revalidatePath("/messages");
  revalidatePath("/messages/" + conversationId);
  if (String(formData.get("returnTo") || "") === "conversation") redirect("/messages/" + conversationId + "?groupUpdated=1");
  redirect("/messages?view=groups&groupUpdated=1");
}

/** Admin or Head Teacher can publish a school-wide announcement. */
export async function createSchoolAnnouncementAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !(await isAnnouncementPublisher(user.id, user.role))) return;

  const title = String(formData.get("title") || "").trim();
  const content = String(formData.get("content") || "").trim();
  const audience = String(formData.get("audience") || "school");
  const currentConversationId = String(formData.get("currentConversationId") || "");
  const requiresAcknowledgement = formData.get("requiresAcknowledgement") === "on" || formData.get("requiresAcknowledgement") === "true";
  if (!title || title.length > 100 || !content || content.length > MAX_MESSAGE_LENGTH) return;

  await ensureSchoolCommunicationGroups();
  let targetId = "";
  if (audience === "school") {
    const schoolGroup = await prisma.conversation.findFirst({
      where: { systemGroupKey: "school:all", type: "GROUP" },
      select: { id: true },
    });
    targetId = schoolGroup?.id ?? "";
  } else if (audience === "this") {
    targetId = currentConversationId;
  } else if (audience.startsWith("group:")) {
    targetId = audience.slice("group:".length);
  }
  if (!targetId) return;

  const target = await prisma.conversation.findFirst({
    where: {
      id: targetId,
      type: "GROUP",
      members: { some: { userId: user.id, hiddenAt: null } },
    },
    include: { members: { where: { hiddenAt: null }, select: { userId: true } } },
  });
  if (!target || !target.members.some((member) => member.userId === user.id)) return;
  const recipients = [...new Set(target.members.map((member) => member.userId))];
  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.conversationMessage.create({
      data: {
        conversationId: target.id,
        senderId: user.id,
        content,
        kind: "ANNOUNCEMENT",
        announcementTitle: title,
        requiresAcknowledgement,
        deliveries: {
          create: recipients.filter((id) => id !== user.id).map((recipientId) => ({ recipientId })),
        },
      },
      select: { id: true, conversationId: true },
    });
    await tx.conversation.update({ where: { id: target.id }, data: { updatedAt: new Date() } });
    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: "PUBLISH_OFFICIAL_ANNOUNCEMENT",
        details: JSON.stringify({ messageId: created.id, conversationId: target.id, title, audience, requiresAcknowledgement }),
      },
    });
    return created;
  });

  await Promise.all(recipients.filter((id) => id !== user.id).map((id) =>
    sendNotification(id, "Official school announcement", title, "/messages/" + target.id)
  ));
  revalidatePath("/messages");
  revalidatePath("/messages/" + target.id);
  redirect("/messages/" + message.conversationId);
}



/** Record the current member's acknowledgement of an official announcement. */
export async function acknowledgeAnnouncementAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.status !== "ACTIVE" || user.role === "LEARNER" || user.role === "GATEKEEPER") return;
  const messageId = String(formData.get("messageId") || "");
  if (!messageId) return;
  const message = await prisma.conversationMessage.findFirst({
    where: {
      id: messageId,
      deletedAt: null,
      kind: "ANNOUNCEMENT",
      requiresAcknowledgement: true,
      senderId: { not: user.id },
      conversation: { members: { some: { userId: user.id, hiddenAt: null } } },
    },
    select: { id: true, conversationId: true },
  });
  if (!message) return;
  await prisma.announcementAcknowledgement.upsert({
    where: { messageId_userId: { messageId: message.id, userId: user.id } },
    create: { messageId: message.id, userId: user.id },
    update: {},
  });
  revalidatePath("/messages");
  revalidatePath("/messages/" + message.conversationId);
}

/** Update the original published announcement and preserve its previous version. */
export async function editSchoolAnnouncementAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !(await isAnnouncementPublisher(user.id, user.role))) return;

  const messageId = String(formData.get("messageId") || "");
  const title = String(formData.get("title") || "").trim();
  const content = String(formData.get("content") || "").trim();
  if (!messageId || !title || title.length > 100 || !content || content.length > MAX_MESSAGE_LENGTH) return;

  const announcement = await prisma.conversationMessage.findFirst({
    where: {
      id: messageId,
      kind: "ANNOUNCEMENT",
      deletedAt: null,
      conversation: { type: "GROUP", members: { some: { userId: user.id, hiddenAt: null } } },
    },
    select: {
      id: true,
      senderId: true,
      content: true,
      announcementTitle: true,
      conversationId: true,
      conversation: { select: { members: { where: { hiddenAt: null }, select: { userId: true } } } },
    },
  });
  if (!announcement) return;
  if (user.role === "SUB_ADMIN" && announcement.senderId !== user.id) return;
  if (announcement.content === content && announcement.announcementTitle === title) return;

  await prisma.$transaction(async (tx) => {
    await tx.announcementRevision.create({
      data: {
        messageId: announcement.id,
        editorId: user.id,
        previousTitle: announcement.announcementTitle ?? "School announcement",
        previousContent: announcement.content,
      },
    });
    await tx.conversationMessage.update({
      where: { id: announcement.id },
      data: { content, announcementTitle: title, editedAt: new Date() },
    });
    await tx.conversation.update({
      where: { id: announcement.conversationId },
      data: { updatedAt: new Date() },
    });
    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: "EDIT_OFFICIAL_ANNOUNCEMENT",
        details: JSON.stringify({ messageId: announcement.id, conversationId: announcement.conversationId, title }),
      },
    });
  });

  await Promise.all(announcement.conversation.members
    .filter(({ userId }) => userId !== user.id)
    .map(({ userId }) => sendNotification(userId, "Announcement updated", title, "/messages/" + announcement.conversationId)));
  revalidatePath("/messages");
  revalidatePath("/messages/" + announcement.conversationId);
}

/** Only current members may post; announcement threads are read-only for recipients. */
export async function sendConversationMessageAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") redirect("/login");

  const conversationId = String(formData.get("conversationId") || "");
  const content = String(formData.get("content") || "").trim();
  const replyToId = String(formData.get("replyToId") || "").trim() || null;
  const learnerId = String(formData.get("learnerId") || "").trim() || null;
  if (!conversationId) redirect("/messages?sendError=missing-chat");
  if (!content || content.length > MAX_MESSAGE_LENGTH) {
    redirect(`/messages/${conversationId}?sendError=empty#composer`);
  }
  if (!(await canPostToConversation(user.id, conversationId))) {
    redirect(`/messages/${conversationId}?sendError=not-allowed#composer`);
  }
  // Every direct conversation must respect the sender/recipient policy in both
  // directions. Group conversations remain available to all admitted members.
  const directConversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { type: true, members: { select: { userId: true } } },
  });
  if (directConversation?.type === "DIRECT") {
    const otherMember = directConversation.members.find((member) => member.userId !== user.id);
    if (!otherMember || !(await canMessageUser(user.id, otherMember.userId))) {
      redirect(`/messages/${conversationId}?sendError=not-allowed#composer`);
    }
  }
  if (learnerId) {
    const linkedLearner = await prisma.learnerProfile.findFirst({
      where: { id: learnerId, guardians: { some: { guardian: { userId: user.id } } } },
      select: { id: true },
    });
    if (user.role !== "PARENT" || !linkedLearner) redirect("/messages/" + conversationId + "?sendError=invalid-learner#composer");
  }

  if (replyToId) {
    const replyTarget = await prisma.conversationMessage.findFirst({
      where: { id: replyToId, conversationId, deletedAt: null },
      select: { id: true },
    });
    if (!replyTarget) redirect(`/messages/${conversationId}?sendError=reply-missing#composer`);
  }

  try {
    const members = await prisma.$transaction(async (tx) => {
      const recipients = await tx.conversationMember.findMany({
        where: { conversationId, userId: { not: user.id } },
        select: { userId: true },
      });
      await tx.conversationMessage.create({
        data: {
          conversationId,
          senderId: user.id,
          content,
          replyToId,
          learnerId,
          deliveries: { create: recipients.map(({ userId }) => ({ recipientId: userId })) },
        },
      });
      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });
      await tx.conversationMember.updateMany({
        where: { conversationId },
        data: { hiddenAt: null },
      });
      return recipients;
    });

    await Promise.all(members.map(({ userId }) =>
      sendNotification(userId, "New message", content, `/messages/${conversationId}`)
    ));
  } catch (error) {
    console.error("Could not send conversation message", error);
    redirect(`/messages/${conversationId}?sendError=failed#composer`);
  }

  revalidatePath("/messages");
  revalidatePath(`/messages/${conversationId}`);
  revalidatePath("/parent/messages");
  revalidatePath("/admin/messages");
  redirect(`/messages/${conversationId}?sent=1#composer`);
}


/** Resend one of the current user's existing messages as a fresh message. */
export async function resendConversationMessageAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const messageId = String(formData.get("messageId") || "");
  if (!messageId) return;

  const original = await prisma.conversationMessage.findFirst({
    where: {
      id: messageId,
      senderId: user.id,
      deletedAt: null,
      conversation: { members: { some: { userId: user.id } } },
    },
    select: { id: true, content: true, conversationId: true },
  });
  if (!original || !(await canAccessConversation(user.id, original.conversationId)) || !(await canPostToConversation(user.id, original.conversationId))) return;

  try {
    const members = await prisma.conversationMember.findMany({
      where: { conversationId: original.conversationId, userId: { not: user.id } },
      select: { userId: true },
    });
    await prisma.conversationMessage.create({
      data: {
        conversationId: original.conversationId,
        senderId: user.id,
        content: original.content,
        deliveries: { create: members.map(({ userId }) => ({ recipientId: userId })) },
      },
    });
    await prisma.conversation.update({
      where: { id: original.conversationId },
      data: { updatedAt: new Date() },
    });
    await Promise.all(members.map(({ userId }) =>
      sendNotification(userId, "Resent message", original.content, `/messages/${original.conversationId}`)
    ));
    revalidatePath("/messages");
    revalidatePath(`/messages/${original.conversationId}`);
  } catch (error) {
    console.error("Could not resend conversation message", error);
  }
}

/** Toggle inbox-only pin, mute and archive preferences for the signed-in member. */
export async function updateConversationPreferenceAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const conversationId = String(formData.get("conversationId") || "");
  const preference = String(formData.get("preference") || "");
  if (!conversationId || !["pin", "mute", "archive"].includes(preference)) return;

  const membership = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    select: { id: true, isPinned: true, isMuted: true, archivedAt: true },
  });
  if (!membership || !(await canAccessConversation(user.id, conversationId))) return;

  await prisma.conversationMember.update({
    where: { id: membership.id },
    data: preference === "pin"
      ? { isPinned: !membership.isPinned }
      : preference === "mute"
        ? { isMuted: !membership.isMuted }
        : { archivedAt: membership.archivedAt ? null : new Date() },
  });
  revalidatePath("/messages");
  revalidatePath(`/messages/${conversationId}`);
}

/** Bulk archive or remove selected conversations from the current user's inbox. */
export async function bulkManageConversationsAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER" || user.role === "GATEKEEPER") return;
  const ids = [...new Set(formData.getAll("conversationIds").map((value) => String(value)).filter(Boolean))].slice(0, 100);
  const operation = String(formData.get("operation") || "");
  if (!ids.length || !["archive", "remove"].includes(operation)) return;
  const accessible = await Promise.all(ids.map(async (id) => (await canAccessConversation(user.id, id)) ? id : null));
  const validIds = accessible.filter((id): id is string => Boolean(id));
  if (!validIds.length) return;
  await prisma.conversationMember.updateMany({
    where: { userId: user.id, conversationId: { in: validIds } },
    data: operation === "archive" ? { archivedAt: new Date() } : { hiddenAt: new Date() },
  });
  await prisma.auditLog.create({
    data: { userId: user.id, action: operation === "archive" ? "BULK_ARCHIVE_CONVERSATIONS" : "BULK_REMOVE_CONVERSATIONS_FROM_INBOX", details: JSON.stringify({ conversationIds: validIds, count: validIds.length }) },
  });
  revalidatePath("/messages");
}

/** Toggle one of the template's supported emoji reactions on a message. */
export async function toggleConversationMessageReactionAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const messageId = String(formData.get("messageId") || "");
  const emoji = String(formData.get("emoji") || "");
  const allowed = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
  if (!messageId || !allowed.includes(emoji)) return;

  const message = await prisma.conversationMessage.findFirst({
    where: {
      id: messageId,
      deletedAt: null,
      conversation: { members: { some: { userId: user.id } } },
    },
    select: { id: true, conversationId: true },
  });
  if (!message || !(await canAccessConversation(user.id, message.conversationId))) return;

  const existing = await prisma.conversationMessageReaction.findUnique({
    where: { messageId_userId_emoji: { messageId, userId: user.id, emoji } },
    select: { id: true },
  });
  if (existing) {
    await prisma.conversationMessageReaction.delete({ where: { id: existing.id } });
  } else {
    await prisma.conversationMessageReaction.create({ data: { messageId, userId: user.id, emoji } });
  }

  revalidatePath(`/messages/${message.conversationId}`);
}

/** Mark incoming messages as delivered once the recipient's inbox/chat has loaded them. */
export async function markConversationDeliveredAction(conversationId: string) {
  const user = await getCurrentUser();
  if (!user || !conversationId || !(await canAccessConversation(user.id, conversationId))) return;

  await prisma.conversationMessageDelivery.updateMany({
    where: {
      recipientId: user.id,
      deliveredAt: null,
      message: { conversationId, senderId: { not: user.id } },
    },
    data: { deliveredAt: new Date() },
  });
}

/** Update the member's read cursor; unread counts can be derived from messages after it. */
export async function markConversationReadAction(conversationId: string) {
  const user = await getCurrentUser();
  if (!user || !conversationId || !(await canAccessConversation(user.id, conversationId))) return;

  const readAt = new Date();
  await prisma.$transaction([
    prisma.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId: user.id } },
      data: { lastReadAt: readAt, hiddenAt: null },
    }),
    prisma.conversationMessageDelivery.updateMany({
      where: {
        recipientId: user.id,
        readAt: null,
        message: { conversationId, senderId: { not: user.id } },
      },
      data: { deliveredAt: readAt, readAt },
    }),
  ]);
  revalidatePath("/messages");
}


/** Soft-delete a message for everyone in its conversation. Authors may delete
 * their own messages; Admins may moderate messages in conversations they belong to. */
export async function deleteConversationMessageAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const messageId = String(formData.get("messageId") || "");
  if (!messageId) return;

  const message = await prisma.conversationMessage.findFirst({
    where: {
      id: messageId,
      conversation: { members: { some: { userId: user.id } } },
    },
    select: { id: true, senderId: true, conversationId: true, deletedAt: true },
  });
  if (!message || message.deletedAt || user.role !== "ADMIN") return;

  await prisma.conversationMessage.update({
    where: { id: message.id },
    data: { deletedAt: new Date() },
  });
  await deleteMessageAttachments({ messageIds: [message.id] });

  revalidatePath("/messages");
  revalidatePath(`/messages/${message.conversationId}`);
}

/** Let the original sender know that a recipient needs an expired attachment shared again. */
export async function requestAttachmentReshareAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const attachmentId = String(formData.get("attachmentId") || "");
  if (!attachmentId) return;

  const attachment = await prisma.conversationAttachment.findFirst({
    where: {
      id: attachmentId,
      OR: [{ deletedAt: { not: null } }, { expiresAt: { lte: new Date() } }],
      message: { conversation: { members: { some: { userId: user.id } } } },
    },
    select: {
      senderId: true,
      originalName: true,
      message: { select: { conversationId: true } },
    },
  });
  if (!attachment || attachment.senderId === user.id || !(await canAccessConversation(user.id, attachment.message.conversationId))) return;

  await sendNotification(
    attachment.senderId,
    "Attachment requested again",
    user.name + " needs you to share " + attachment.originalName + " again.",
    "/messages/" + attachment.message.conversationId,
  );
  revalidatePath("/messages/" + attachment.message.conversationId);
}


/** Hide a message only from the current user's view. */
export async function hideConversationMessageAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;
  const messageId = String(formData.get("messageId") || "");
  const message = await prisma.conversationMessage.findFirst({
    where: { id: messageId, conversation: { members: { some: { userId: user.id } } } },
    select: { id: true, conversationId: true },
  });
  if (!message || !(await canAccessConversation(user.id, message.conversationId))) return;
  await prisma.conversationMessageVisibility.createMany({
    data: [{ messageId: message.id, userId: user.id }],
    skipDuplicates: true,
  });
  revalidatePath("/messages");
  revalidatePath("/messages/" + message.conversationId);
}

/** The sender (or Admin) can replace a message with a shared deleted-message placeholder. */
export async function deleteConversationMessageForEveryoneAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;
  const messageId = String(formData.get("messageId") || "");
  const message = await prisma.conversationMessage.findFirst({
    where: { id: messageId, deletedAt: null, conversation: { members: { some: { userId: user.id } } } },
    select: { id: true, senderId: true, kind: true, conversationId: true, conversation: { select: { type: true } } },
  });
  if (!message || message.kind === "ANNOUNCEMENT" || message.conversation.type === "ANNOUNCEMENT" || (message.senderId !== user.id && user.role !== "ADMIN")) return;
  await prisma.$transaction([
    prisma.conversationMessage.update({ where: { id: message.id }, data: { deletedAt: new Date() } }),
    prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "DELETE_MESSAGE_FOR_EVERYONE",
        details: JSON.stringify({ messageId: message.id, senderId: message.senderId, conversationId: message.conversationId }),
      },
    }),
  ]);
  await deleteMessageAttachments({ messageIds: [message.id] });
  revalidatePath("/messages");
  revalidatePath("/messages/" + message.conversationId);
}

/** Clear only this member's visible message history. */
export async function clearConversationForMeAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;
  const conversationId = String(formData.get("conversationId") || "");
  if (!conversationId || !(await canAccessConversation(user.id, conversationId))) return;
  const now = new Date();
  await prisma.conversationMember.update({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    data: { clearedAt: now, lastReadAt: now },
  });
  revalidatePath("/messages");
  revalidatePath("/messages/" + conversationId);
}

/** Remove this conversation from only the current member's chat list. */
export async function hideConversationForMeAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;
  const conversationId = String(formData.get("conversationId") || "");
  if (!conversationId || !(await canAccessConversation(user.id, conversationId))) return;
  await prisma.conversationMember.update({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    data: { hiddenAt: new Date() },
  });
  revalidatePath("/messages");
  redirect("/messages");
}

/** Group creators, Admins and the Head Teacher may rename a group. */
export async function renameGroupConversationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;
  const conversationId = String(formData.get("conversationId") || "");
  const title = String(formData.get("title") || "").trim();
  if (!conversationId || !title || title.length > 100) return;
  const group = await prisma.conversation.findFirst({
    where: { id: conversationId, type: "GROUP" },
    select: { id: true, title: true, createdById: true, systemGroupKey: true },
  });
  if (!group || group.systemGroupKey !== null || !(await canManageGroupConversation(user.id, user.role, group.createdById))) return;
  await prisma.$transaction([
    prisma.conversation.update({ where: { id: group.id }, data: { title } }),
    prisma.auditLog.create({ data: { userId: user.id, action: "RENAME_GROUP", details: JSON.stringify({ conversationId, oldTitle: group.title, newTitle: title }) } }),
  ]);
  revalidatePath("/messages");
  revalidatePath("/messages/" + conversationId);
}

/** Admin-only removal of a conversation and its contents for all participants. */
export async function deleteConversationForEveryoneAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return;
  const conversationId = String(formData.get("conversationId") || "");
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId },
    select: { id: true, type: true, title: true, systemGroupKey: true, _count: { select: { members: true, messages: true } } },
  });
  // Official announcements and automatically managed school groups are protected.
  if (!conversation || conversation.systemGroupKey || conversation.type === "ANNOUNCEMENT") return;
  const protectedAnnouncementCount = await prisma.conversationMessage.count({ where: { conversationId, kind: "ANNOUNCEMENT" } });
  if (protectedAnnouncementCount > 0) return;
  const now = new Date();
  await prisma.$transaction([
    prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "DELETE_CONVERSATION_FOR_EVERYONE",
        details: JSON.stringify({
          conversationId,
          type: conversation.type,
          title: conversation.title,
          members: conversation._count.members,
          messages: conversation._count.messages,
          mode: "soft-delete-and-hide",
        }),
      },
    }),
    prisma.conversationMessage.updateMany({ where: { conversationId }, data: { deletedAt: now } }),
    prisma.conversationAttachment.updateMany({ where: { message: { conversationId }, deletedAt: null }, data: { deletedAt: now } }),
    prisma.conversationMember.updateMany({ where: { conversationId }, data: { hiddenAt: now } }),
  ]);
  await deleteMessageAttachments({ conversationId });
  revalidatePath("/messages");
  redirect("/messages");
}

/** Forward a message to one or more permitted contacts, using a separate direct chat for each recipient. */
export async function forwardConversationMessageAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const messageId = String(formData.get("messageId") || "");
  const receiverIds = [...new Set([
    ...formData.getAll("receiverIds").map((value) => String(value)),
    String(formData.get("receiverId") || ""),
  ].filter((id) => id && id !== user.id))].slice(0, 50);
  if (!messageId || !receiverIds.length) return;

  const original = await prisma.conversationMessage.findFirst({
    where: {
      id: messageId,
      deletedAt: null,
      hiddenForUsers: { none: { userId: user.id } },
      conversation: { members: { some: { userId: user.id } } },
    },
    select: { id: true, content: true, conversationId: true },
  });
  if (!original || !(await canAccessConversation(user.id, original.conversationId))) return;

  const permittedReceiverIds = (await Promise.all(receiverIds.map(async (receiverId) =>
    await canMessageUser(user.id, receiverId) ? receiverId : null
  ))).filter((id): id is string => Boolean(id));
  if (!permittedReceiverIds.length) return;

  const forwardPrefix = "Forwarded message:\n";
  const forwardedContent = forwardPrefix + (original.content || "[Attachment message — please ask the sender to share the attachment again]").slice(0, MAX_MESSAGE_LENGTH - forwardPrefix.length);
  const destinationConversationIds: string[] = [];

  for (const receiverId of permittedReceiverIds) {
    const directKey = [user.id, receiverId].sort().join(":");
    const conversation = await prisma.conversation.upsert({
      where: { directKey },
      update: {},
      create: {
        type: "DIRECT",
        directKey,
        createdById: user.id,
        members: { create: [{ userId: user.id }, { userId: receiverId }] },
      },
      select: { id: true },
    });

    await prisma.conversationMember.createMany({
      data: [{ conversationId: conversation.id, userId: user.id }, { conversationId: conversation.id, userId: receiverId }],
      skipDuplicates: true,
    });

    await prisma.$transaction([
      prisma.conversationMessage.create({
        data: {
          conversationId: conversation.id,
          senderId: user.id,
          content: forwardedContent,
          // Preserve the source message as a navigable reference. The UI only
          // exposes the link when the recipient can still access its conversation.
          replyToId: original.id,
          deliveries: { create: [{ recipientId: receiverId }] },
        },
      }),
      prisma.conversation.update({
        where: { id: conversation.id },
        data: { updatedAt: new Date() },
      }),
      prisma.conversationMember.updateMany({
        where: { conversationId: conversation.id },
        data: { hiddenAt: null },
      }),
    ]);

    await sendNotification(receiverId, "Forwarded message", user.name + " forwarded you a message.", "/messages/" + conversation.id);
    destinationConversationIds.push(conversation.id);
    revalidatePath("/messages/" + conversation.id);
  }

  revalidatePath("/messages");
  redirect("/messages/" + destinationConversationIds[0]);
}

/** Acknowledge the school's disclosed, audit-logged private-conversation oversight policy. */
export async function acknowledgeOversightNoticeAction() {
  const user = await getCurrentUser();
  if (!user || user.status !== "ACTIVE" || user.role === "LEARNER" || user.role === "GATEKEEPER") return;
  if (user.oversightNoticeAcknowledgedAt) return;
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { oversightNoticeAcknowledgedAt: new Date() } }),
    prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "ACKNOWLEDGE_PRIVATE_CONVERSATION_OVERSIGHT_NOTICE",
        details: "User acknowledged the notice explaining authorised, audit-logged private conversation oversight.",
      },
    }),
  ]);
  revalidatePath("/messages");
}

/** Search private Parent/Teacher/Bursar conversations; every search is audited with its stated reason. */
export async function searchPrivateConversationOversightAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !(await canOverseePrivateConversations(user.id, user.role))) return;
  const query = String(formData.get("q") || "").trim().slice(0, 120);
  const from = String(formData.get("from") || "").trim();
  const to = String(formData.get("to") || "").trim();
  const reason = String(formData.get("reason") || "").trim().slice(0, 300);
  if (!reason || reason.length < 5) redirect("/messages/oversight?error=reason");
  const fromDate = from ? new Date(from) : null;
  const toDate = to ? new Date(to) : null;
  if ((fromDate && Number.isNaN(fromDate.getTime())) || (toDate && Number.isNaN(toDate.getTime())) || (fromDate && toDate && fromDate > toDate)) {
    redirect("/messages/oversight?error=date");
  }
  const audit = await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "PRIVATE_CONVERSATION_OVERSIGHT_SEARCH",
      details: JSON.stringify({ query, from: from || null, to: to || null, reason }),
    },
    select: { id: true },
  });
  redirect("/messages/oversight?auditId=" + encodeURIComponent(audit.id));
}

/** Hide an inappropriate shared attachment for all participants without deleting the stored file. */
export async function moderateConversationAttachmentAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.status !== "ACTIVE") return;
  const attachmentId = String(formData.get("attachmentId") || "");
  const reason = String(formData.get("reason") || "").trim().slice(0, 300);
  if (!attachmentId || reason.length < 5) return;
  const allowed = user.role === "ADMIN" || (user.role === "SUB_ADMIN" && await hasSubAdminPermission(user.id, "moderate_attachments"));
  if (!allowed) return;
  const attachment = await prisma.conversationAttachment.findFirst({
    where: {
      id: attachmentId,
      deletedAt: null,
      message: {
        deletedAt: null,
        conversation: { type: { not: "ANNOUNCEMENT" }, members: { some: { userId: user.id } } },
      },
    },
    select: { id: true, originalName: true, message: { select: { conversationId: true } } },
  });
  if (!attachment || !(await canAccessConversation(user.id, attachment.message.conversationId))) return;
  await prisma.$transaction([
    prisma.conversationAttachment.update({ where: { id: attachment.id }, data: { deletedAt: new Date() } }),
    prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "MESSAGE_ATTACHMENT_MODERATED",
        details: JSON.stringify({ attachmentId, fileName: attachment.originalName, conversationId: attachment.message.conversationId, reason }),
      },
    }),
  ]);
  await deleteMessageAttachments({ attachmentIds: [attachment.id] });
  const participants = await prisma.conversationMember.findMany({
    where: { conversationId: attachment.message.conversationId },
    select: { userId: true },
  });
  await Promise.all(participants.filter((member) => member.userId !== user.id).map((member) =>
    sendNotification(member.userId, "Shared attachment hidden", "A shared file was hidden by school moderation. Reason: " + reason, "/messages/" + attachment.message.conversationId)
  ));
  revalidatePath("/messages");
  revalidatePath("/messages/" + attachment.message.conversationId);
}
