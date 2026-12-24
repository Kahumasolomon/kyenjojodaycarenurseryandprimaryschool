import { prisma } from "@/lib/db";
import { canMessageUser } from "@/lib/messaging";

/**
 * Conversation access is membership-based. Never rely on a hidden/filtered UI
 * as authorization; call these checks from every server action and read route.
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
      select: { id: true },
    }),
    prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { type: true, members: { select: { userId: true } } },
    }),
  ]);

  if (user?.status !== "ACTIVE" || !conversation) return false;
  if (!membership && user.role === "ADMIN") {
    const ticket = await prisma.complaint.findFirst({ where: { conversationId }, select: { id: true } });
    if (ticket) return true;
  }
  if (!membership) return false;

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
        members: { some: { userId } },
      },
      select: { type: true, createdById: true },
    }),
  ]);

  if (!user || user.status !== "ACTIVE") return false;
  if (!conversationMembership && user.role === "ADMIN") {
    const ticket = await prisma.complaint.findFirst({ where: { conversationId }, select: { id: true } });
    if (ticket) return true;
  }
  if (!conversationMembership) return false;
  if (conversationMembership.type !== "ANNOUNCEMENT") return true;

  return user.role === "ADMIN" || conversationMembership.createdById === userId;
}
