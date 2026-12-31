import { prisma } from "@/lib/db";
import { canMessageUser, getActiveMessagingRestriction } from "@/lib/messaging";

/**
 * Conversation access is membership-based. Never rely on hidden UI as auth.
 */
export async function canAccessConversation(userId: string, conversationId: string): Promise<boolean> {
  if (!userId || !conversationId) return false;

  const [user, membership, conversation] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, status: true },
    }),
    prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
      select: { id: true, hiddenAt: true },
    }),
    prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { type: true, members: { select: { userId: true } } },
    }),
  ]);

  if (user?.status !== "ACTIVE" || !membership || membership.hiddenAt || !conversation) return false;

  // Direct chats must always respect the same sender/recipient policy in both
  // directions, including old or manually-created conversations. Group access
  // is governed by membership and is intentionally separate.
  if (conversation.type === "DIRECT") {
    const otherMember = conversation.members.find((member) => member.userId !== userId);
    if (!otherMember || !(await canMessageUser(userId, otherMember.userId))) return false;
  }

  return true;
}

/**
 * Members may post in direct and group chats. Announcements are one-way:
 * only the staff member who created the announcement, or an Admin, may post.
 */
export async function canPostToConversation(userId: string, conversationId: string): Promise<boolean> {
  if (!userId || !conversationId) return false;

  const [user, conversationMembership] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, status: true },
    }),
    prisma.conversation.findFirst({
      where: {
        id: conversationId,
        members: { some: { userId, hiddenAt: null } },
      },
      select: { type: true, createdById: true, members: { where: { userId, hiddenAt: null }, select: { postingRestrictedUntil: true } } },
    }),
  ]);

  if (!user || user.status !== "ACTIVE" || !conversationMembership) return false;
  if (await getActiveMessagingRestriction(userId)) return false;
  const restrictionExpiry = conversationMembership.members[0]?.postingRestrictedUntil;
  if (conversationMembership.type === "GROUP" && restrictionExpiry && restrictionExpiry > new Date()) return false;
  if (conversationMembership.type !== "ANNOUNCEMENT") return true;

  return user.role === "ADMIN" || conversationMembership.createdById === userId;
}
