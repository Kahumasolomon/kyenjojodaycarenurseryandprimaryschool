"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { canAccessConversation } from "@/lib/conversations";
import { revalidatePath } from "next/cache";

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

  const result = await prisma.conversationMessage.updateMany({
    where: deletableWhere,
    data: { deletedAt: new Date() },
  });

  if (result.count > 0) {
    await prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
    revalidatePath("/messages");
    revalidatePath(`/messages/${conversationId}`);
  }
}

/** Clear this user's view of a conversation without changing messages for other participants. */
export async function clearConversationMessagesAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role === "LEARNER") return;

  const conversationId = String(formData.get("conversationId") || "");
  if (!conversationId || !(await canAccessConversation(user.id, conversationId))) return;

  // clearedAt is stored on this user's membership and is already applied by the
  // conversation page when loading history. Never soft-delete shared messages here.
  const result = await prisma.conversationMember.updateMany({
    where: { conversationId, userId: user.id },
    data: { clearedAt: new Date() },
  });

  if (result.count > 0) {
    revalidatePath("/messages");
    revalidatePath(`/messages/${conversationId}`);
  }
}
