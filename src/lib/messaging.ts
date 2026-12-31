import { prisma } from "@/lib/db";

import { sendNotification } from "@/lib/notifications";

export async function hasSubAdminPermission(userId: string, permission: string): Promise<boolean> {
  if (!userId || !permission) return false;
  const record = await prisma.subAdminPermission.findUnique({
    where: { userId_permission: { userId, permission } },
    select: { id: true },
  });
  return Boolean(record);
}

export async function canOverseePrivateConversations(userId: string, role: string): Promise<boolean> {
  if (role === "ADMIN") return true;
  if (role !== "TEACHER") return false;
  const profile = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: { isHeadTeacher: true },
  });
  return profile?.isHeadTeacher === true;
}

/**
 * Server-side messaging authorization. UI recipient lists are convenience only;
 * every message write must pass this check independently.
 */
export async function canMessageUser(senderId: string, receiverId: string): Promise<boolean> {
  if (!senderId || !receiverId || senderId === receiverId) return false;

  const [sender, receiver] = await Promise.all([
    prisma.user.findUnique({ where: { id: senderId }, select: { id: true, role: true, status: true } }),
    prisma.user.findUnique({ where: { id: receiverId }, select: { id: true, role: true, status: true } }),
  ]);
  if (!sender || !receiver || sender.status !== "ACTIVE" || receiver.status !== "ACTIVE" || receiver.role === "LEARNER" || receiver.role === "GATEKEEPER") return false;
  if (sender.role === "ADMIN") return true;

  // Sub-Admin permissions are reciprocal for replies: a recipient may answer
  // a Sub-Admin only when that Sub-Admin has permission to contact their role.
  if (sender.role === "SUB_ADMIN" || receiver.role === "SUB_ADMIN") {
    const subAdmin = sender.role === "SUB_ADMIN" ? sender : receiver;
    const other = sender.role === "SUB_ADMIN" ? receiver : sender;
    if (other.role === "ADMIN") return true;
    if (other.role === "TEACHER") {
      const teacher = await prisma.teacherProfile.findUnique({
        where: { userId: other.id },
        select: { isHeadTeacher: true },
      });
      if (teacher?.isHeadTeacher) return true;
      return hasSubAdminPermission(subAdmin.id, "communicate_teachers");
    }
    const permissionByRole: Record<string, string> = {
      PARENT: "communicate_parents",
      BURSAR: "communicate_bursar",
      OTHER_STAFF: "communicate_other_staff",
    };
    const permission = permissionByRole[other.role];
    return permission ? hasSubAdminPermission(subAdmin.id, permission) : false;
  }

  // Admin, Teachers and Bursar can communicate across their staff roles.
  const staffRoles = new Set(["ADMIN", "TEACHER", "BURSAR"]);
  if (staffRoles.has(sender.role) && staffRoles.has(receiver.role)) return true;
  if (sender.role === "GATEKEEPER") return receiver.role === "ADMIN";

  if (sender.role === "PARENT") {
    if (receiver.role === "ADMIN" || receiver.role === "OTHER_STAFF" || receiver.role === "BURSAR") return true;
    if (receiver.role !== "TEACHER") return false;
    const [guardian, teacher] = await Promise.all([
      prisma.guardianProfile.findUnique({
        where: { userId: senderId },
        select: { learners: { select: { learner: { select: { classLevel: true, stream: true } } } } },
      }),
      prisma.teacherProfile.findUnique({
        where: { userId: receiverId },
        include: { classTeacherAssignment: true, subjectAssignments: true },
      }),
    ]);
    if (!guardian || !teacher) return false;
    if (teacher.isHeadTeacher) return guardian.learners.length > 0;
    return guardian.learners.some(({ learner }) => {
      const classMatch =
        teacher.classTeacherAssignment?.classLevel === learner.classLevel &&
        (!teacher.classTeacherAssignment.stream || teacher.classTeacherAssignment.stream === learner.stream);
      const subjectMatch = teacher.subjectAssignments.some((assignment) =>
        assignment.classLevel === learner.classLevel &&
        (!assignment.stream || assignment.stream === learner.stream)
      );
      return classMatch || subjectMatch;
    });
  }

  if (sender.role === "TEACHER") {
    if (receiver.role === "ADMIN" || receiver.role === "TEACHER") return true;
    const teacher = await prisma.teacherProfile.findUnique({
      where: { userId: senderId },
      include: { classTeacherAssignment: true, subjectAssignments: true },
    });
    if (!teacher) return false;
    if (receiver.role === "OTHER_STAFF") return teacher.isHeadTeacher;
    if (receiver.role !== "PARENT") return false;
    const guardian = await prisma.guardianProfile.findUnique({
      where: { userId: receiverId },
      select: { learners: { select: { learner: { select: { classLevel: true, stream: true } } } } },
    });
    if (!guardian) return false;
    if (teacher.isHeadTeacher) return guardian.learners.length > 0;
    return guardian.learners.some(({ learner }) => {
      const classMatch =
        teacher.classTeacherAssignment?.classLevel === learner.classLevel &&
        (!teacher.classTeacherAssignment.stream || teacher.classTeacherAssignment.stream === learner.stream);
      const subjectMatch = teacher.subjectAssignments.some((assignment) =>
        assignment.classLevel === learner.classLevel &&
        (!assignment.stream || assignment.stream === learner.stream)
      );
      return classMatch || subjectMatch;
    });
  }

  if (sender.role === "BURSAR") return receiver.role === "ADMIN" || receiver.role === "OTHER_STAFF" || receiver.role === "PARENT";

  if (sender.role === "OTHER_STAFF") {
    // Other Staff may privately message Admin, Bursar, Parents and Other Staff.
    // Teachers (including the Head Teacher) are excluded from private chats;
    // group participation with Teachers is handled separately by canAddUserToGroup.
    return ["ADMIN", "BURSAR", "PARENT", "OTHER_STAFF"].includes(receiver.role);
  }
  return false;
}

/** Group membership is a separate permission from private messaging.
 * Admins and Teachers may include Other Staff in shared groups even though
 * Teachers cannot start private chats with them. */
export async function canAddUserToGroup(creatorId: string, memberId: string): Promise<boolean> {
  if (!creatorId || !memberId || creatorId === memberId) return false;
  const [creator, member] = await Promise.all([
    prisma.user.findUnique({ where: { id: creatorId }, select: { role: true, status: true } }),
    prisma.user.findUnique({ where: { id: memberId }, select: { role: true, status: true } }),
  ]);
  if (!creator || creator.status !== "ACTIVE" || !member || member.status !== "ACTIVE" || member.role === "LEARNER") return false;
  if (member.role === "GATEKEEPER") return false;
  if (creator.role === "SUB_ADMIN") return hasSubAdminPermission(creatorId, "manage_groups");
  if (creator.role !== "ADMIN" && creator.role !== "TEACHER") return false;
  if (member.role === "OTHER_STAFF") return true;
  return canMessageUser(creatorId, memberId);
}

/** Create or reuse a direct conversation and store its message in the shared inbox. */
export async function createDirectConversationMessage(
  senderId: string,
  receiverId: string,
  content: string
): Promise<string | null> {
  const normalizedContent = content.trim();
  if (!normalizedContent || normalizedContent.length > 4000) return null;
  if (await getActiveMessagingRestriction(senderId)) return null;
  if (!(await canMessageUser(senderId, receiverId))) return null;

  const directKey = [senderId, receiverId].sort().join(":");
  const conversation = await prisma.conversation.upsert({
    where: { directKey },
    update: {},
    create: {
      type: "DIRECT",
      directKey,
      createdById: senderId,
      members: { create: [{ userId: senderId }, { userId: receiverId }] },
    },
    select: { id: true },
  });

  // Repair membership on an existing direct conversation as well as creating
  // the first pair. This prevents a stale/partially migrated conversation from
  // making the first message silently fail for one participant.
  await prisma.$transaction(async (tx) => {
    await tx.conversationMember.createMany({
      data: [
        { conversationId: conversation.id, userId: senderId },
        { conversationId: conversation.id, userId: receiverId },
      ],
      skipDuplicates: true,
    });

    const memberships = await tx.conversationMember.findMany({
      where: { conversationId: conversation.id, userId: { in: [senderId, receiverId] } },
      select: { userId: true },
    });
    if (memberships.length !== 2) {
      throw new Error("Direct conversation membership could not be established.");
    }

    await tx.conversationMessage.create({
      data: { conversationId: conversation.id, senderId, content: normalizedContent },
    });
    await tx.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });
  });

  await sendNotification(receiverId, "New message", normalizedContent, `/messages/${conversation.id}`);
  return conversation.id;
}


/** Returns the latest active Admin-wide messaging restriction for an account, if any. */
export async function getActiveMessagingRestriction(userId: string): Promise<{ reason: string; expiresAt: Date | null } | null> {
  if (!userId) return null;
  const rows = await prisma.auditLog.findMany({
    where: {
      action: { in: ["ADMIN_MESSAGING_RESTRICTED", "ADMIN_MESSAGING_RESTRICTION_LIFTED"] },
      details: { contains: userId },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { action: true, details: true },
  });
  for (const row of rows) {
    let details: { targetId?: string; reason?: string; expiresAt?: string | null } = {};
    try { details = JSON.parse(row.details); } catch { continue; }
    if (details.targetId !== userId) continue;
    if (row.action !== "ADMIN_MESSAGING_RESTRICTED") return null;
    const expiresAt = details.expiresAt ? new Date(details.expiresAt) : null;
    if (expiresAt && (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date())) return null;
    return { reason: details.reason ?? "Messaging access restricted by Admin", expiresAt };
  }
  return null;
}
