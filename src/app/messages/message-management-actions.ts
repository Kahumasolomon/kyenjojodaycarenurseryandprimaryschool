"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { canAccessConversation } from "@/lib/conversations";
import { revalidatePath } from "next/cache";
import { deleteMessageAttachments } from "@/lib/message-attachment-cleanup";

/** Bulk soft-delete selected messages. Membership and ownership are rechecked server-side. */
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
    kind: { not: "ANNOUNCEMENT" },
    ...(user.role === "ADMIN" ? {} : { senderId: user.id }),
  };

  const selectedMessages = await prisma.conversationMessage.findMany({
    where: deletableWhere,
    select: { id: true },
  });
  const result = await prisma.conversationMessage.updateMany({
    where: deletableWhere,
    data: { deletedAt: new Date() },
  });

  if (result.count > 0) {
    await deleteMessageAttachments({ messageIds: selectedMessages.map((message) => message.id) });
    await prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
    revalidatePath("/messages");
    revalidatePath(`/messages/${conversationId}`);
  }
}

/** Clear the current user's messages; Admins may clear the whole conversation. */
export async function clearConversationMessagesAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const conversationId = String(formData.get("conversationId") || "");
  if (!conversationId || !(await canAccessConversation(user.id, conversationId))) return;

  const clearableWhere = {
    conversationId,
    deletedAt: null,
    kind: { not: "ANNOUNCEMENT" },
    ...(user.role === "ADMIN" ? {} : { senderId: user.id }),
  };
  const selectedMessages = await prisma.conversationMessage.findMany({
    where: clearableWhere,
    select: { id: true },
  });
  const result = await prisma.conversationMessage.updateMany({
    where: clearableWhere,
    data: { deletedAt: new Date() },
  });

  if (result.count > 0) {
    await deleteMessageAttachments({ messageIds: selectedMessages.map((message) => message.id) });
    await prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
    revalidatePath("/messages");
    revalidatePath(`/messages/${conversationId}`);
  }
}
