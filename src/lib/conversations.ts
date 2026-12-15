import { prisma } from "@/lib/db";

/**
 * Conversation access is membership-based. Never rely on a hidden/filtered UI
 * as authorization; call these checks from every server action and read route.
 */
export async function canAccessConversation(userId: string, conversationId: string): Promise<boolean> {
  if (!userId || !conversationId) return false;

  const [user, membership] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { status: true },
    }),
    prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
      select: { id: true },
    }),
  ]);

  return user?.status === "ACTIVE" && Boolean(membership);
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
        members: { some: { userId } },
      },
      select: { type: true, createdById: true },
    }),
  ]);

  if (!user || user.status !== "ACTIVE" || !conversationMembership) return false;
  if (conversationMembership.type !== "ANNOUNCEMENT") return true;

  return user.role === "ADMIN" || conversationMembership.createdById === userId;
}
