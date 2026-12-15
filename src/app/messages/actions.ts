"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { canMessageUser, createDirectConversationMessage } from "@/lib/messaging";
import { canAccessConversation, canPostToConversation } from "@/lib/conversations";
import { sendNotification } from "@/lib/notifications";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const MAX_MESSAGE_LENGTH = 4000;
const MAX_GROUP_MEMBERS = 50;

async function isAnnouncementPublisher(userId: string, role: string): Promise<boolean> {
  if (role === "ADMIN") return true;
  if (role !== "TEACHER") return false;
  const profile = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: { isHeadTeacher: true },
  });
  return profile?.isHeadTeacher === true;
}

/** Create or reuse a private conversation and send its first message. */
export async function startDirectConversationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const receiverId = String(formData.get("receiverId") || "");
  const content = String(formData.get("content") || "").trim();
  if (!receiverId || !content || content.length > MAX_MESSAGE_LENGTH) return;

  try {
    const conversationId = await createDirectConversationMessage(user.id, receiverId, content);
    if (!conversationId) return;
    revalidatePath("/messages");
    revalidatePath("/parent");
    revalidatePath("/teacher");
    revalidatePath("/admin");
    revalidatePath("/bursar");
    redirect(`/messages/${conversationId}`);
  } catch (error) {
    if (error instanceof Error && "digest" in error && String((error as Error & { digest?: string }).digest).startsWith("NEXT_REDIRECT")) throw error;
    console.error("Could not start direct conversation", error);
  }
}

/** Create a moderated group. Admins can add any active account; teachers can
 * add only recipients allowed by the existing teacher-family relationship rules. */
export async function createGroupConversationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "TEACHER")) return;

  const title = String(formData.get("title") || "").trim();
  const rawMembers = formData.getAll("memberIds").map((value) => String(value));
  const memberIds = [...new Set(rawMembers.filter(Boolean).filter((id) => id !== user.id))];
  if (!title || title.length > 100 || memberIds.length < 2 || memberIds.length >= MAX_GROUP_MEMBERS) return;

  const allowed = await Promise.all(memberIds.map((id) => canMessageUser(user.id, id)));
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

/** Admin or Head Teacher can publish a school-wide announcement. */
export async function createSchoolAnnouncementAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !(await isAnnouncementPublisher(user.id, user.role))) return;

  const title = String(formData.get("title") || "").trim();
  const content = String(formData.get("content") || "").trim();
  if (!title || title.length > 100 || !content || content.length > MAX_MESSAGE_LENGTH) return;

  try {
    const recipients = await prisma.user.findMany({
      where: {
        status: "ACTIVE",
        role: { in: ["ADMIN", "TEACHER", "PARENT", "BURSAR"] },
      },
      select: { id: true },
    });

    const conversation = await prisma.conversation.create({
      data: {
        type: "ANNOUNCEMENT",
        title,
        createdById: user.id,
        members: {
          create: recipients.map(({ id }) => ({ userId: id })),
        },
        messages: {
          create: { senderId: user.id, content },
        },
      },
      select: { id: true },
    });

    await Promise.all(recipients
      .filter(({ id }) => id !== user.id)
      .map(({ id }) => sendNotification(id, "School announcement", title, `/messages/${conversation.id}`)));
    revalidatePath("/messages");
    redirect(`/messages/${conversation.id}`);
  } catch (error) {
    if (error instanceof Error && "digest" in error && String((error as Error & { digest?: string }).digest).startsWith("NEXT_REDIRECT")) throw error;
    console.error("Could not publish school announcement", error);
  }
}

/** Only current members may post; announcement threads are read-only for recipients. */
export async function sendConversationMessageAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const conversationId = String(formData.get("conversationId") || "");
  const content = String(formData.get("content") || "").trim();
  const replyToId = String(formData.get("replyToId") || "").trim() || null;
  if (!conversationId || !content || content.length > MAX_MESSAGE_LENGTH) return;
  if (!(await canPostToConversation(user.id, conversationId))) return;
  if (replyToId) {
    const replyTarget = await prisma.conversationMessage.findFirst({
      where: { id: replyToId, conversationId, deletedAt: null },
      select: { id: true },
    });
    if (!replyTarget) return;
  }

  try {
    const message = await prisma.conversationMessage.create({
      data: { conversationId, senderId: user.id, content, replyToId },
      select: { id: true },
    });
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });
    const members = await prisma.conversationMember.findMany({
      where: { conversationId, userId: { not: user.id } },
      select: { userId: true },
    });
    await Promise.all(members.map(({ userId }) =>
      sendNotification(userId, "New message", content, `/messages/${conversationId}`)
    ));
    revalidatePath("/messages");
    revalidatePath(`/messages/${conversationId}`);
  } catch (error) {
    if (error instanceof Error && "digest" in error && String((error as Error & { digest?: string }).digest).startsWith("NEXT_REDIRECT")) throw error;
    console.error("Could not send conversation message", error);
  }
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
  if (!original || !(await canPostToConversation(user.id, original.conversationId))) return;

  try {
    await prisma.conversationMessage.create({
      data: { conversationId: original.conversationId, senderId: user.id, content: original.content },
    });
    await prisma.conversation.update({
      where: { id: original.conversationId },
      data: { updatedAt: new Date() },
    });
    const members = await prisma.conversationMember.findMany({
      where: { conversationId: original.conversationId, userId: { not: user.id } },
      select: { userId: true },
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

/** Update the member's read cursor; unread counts can be derived from messages after it. */
export async function markConversationReadAction(conversationId: string) {
  const user = await getCurrentUser();
  if (!user || !conversationId || !(await canAccessConversation(user.id, conversationId))) return;

  await prisma.conversationMember.update({
    where: { conversationId_userId: { conversationId, userId: user.id } },
    data: { lastReadAt: new Date() },
  });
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
  if (!message || message.deletedAt || (message.senderId !== user.id && user.role !== "ADMIN")) return;

  await prisma.conversationMessage.update({
    where: { id: message.id },
    data: { deletedAt: new Date() },
  });

  revalidatePath("/messages");
  revalidatePath(`/messages/${message.conversationId}`);
}


/** Bulk soft-delete selected messages. The server rechecks membership and
 * ownership for every ID; clients cannot use this action to delete others' messages. */
export async function bulkDeleteConversationMessagesAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const conversationId = String(formData.get("conversationId") || "");
  const messageIds = [...new Set(formData.getAll("messageIds").map((value) => String(value)).filter(Boolean))];
  if (!conversationId || !messageIds.length || messageIds.length > 100) return;
  if (!(await canAccessConversation(user.id, conversationId))) return;

  const deletableWhere = {
    id: { in: messageIds },
    conversationId,
    deletedAt: null,
    ...(user.role === "ADMIN" ? {} : { senderId: user.id }),
  };

  const result = await prisma.conversationMessage.updateMany({
    where: deletableWhere,
    data: { deletedAt: new Date() },
  });

  if (result.count > 0) {
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });
    revalidatePath("/messages");
    revalidatePath(`/messages/${conversationId}`);
  }
}

/** Clear the current user's messages in this conversation; Admins may clear
 * the whole conversation. Membership is always checked server-side. */
export async function clearConversationMessagesAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const conversationId = String(formData.get("conversationId") || "");
  if (!conversationId || !(await canAccessConversation(user.id, conversationId))) return;

  const result = await prisma.conversationMessage.updateMany({
    where: {
      conversationId,
      deletedAt: null,
      ...(user.role === "ADMIN" ? {} : { senderId: user.id }),
    },
    data: { deletedAt: new Date() },
  });

  if (result.count > 0) {
    await prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
    revalidatePath("/messages");
    revalidatePath(`/messages/${conversationId}`);
  }
}
