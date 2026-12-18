import { prisma } from "@/lib/db";
import { sendNotification } from "@/lib/notifications";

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

  if (!sender || !receiver || sender.status !== "ACTIVE" || receiver.status !== "ACTIVE" || receiver.role === "LEARNER") return false;

  // Staff members can contact one another across school departments.
  const staffRoles = new Set(["ADMIN", "TEACHER", "BURSAR"]);
  if (staffRoles.has(sender.role) && staffRoles.has(receiver.role)) return true;

  if (sender.role === "ADMIN") return true;
  if (sender.role === "GATEKEEPER") return receiver.role === "ADMIN";

  if (sender.role === "PARENT") {
    if (receiver.role === "ADMIN") return true;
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
    if (receiver.role !== "PARENT") return false;

    const [teacher, guardian] = await Promise.all([
      prisma.teacherProfile.findUnique({
        where: { userId: senderId },
        include: { classTeacherAssignment: true, subjectAssignments: true },
      }),
      prisma.guardianProfile.findUnique({
        where: { userId: receiverId },
        select: { learners: { select: { learner: { select: { classLevel: true, stream: true } } } } },
      }),
    ]);
    if (!teacher || !guardian) return false;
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

  if (sender.role === "BURSAR") return receiver.role === "ADMIN";

  return false;
}


/** Create or reuse a direct conversation and store its message in the shared inbox. */
export async function createDirectConversationMessage(
  senderId: string,
  receiverId: string,
  content: string
): Promise<string | null> {
  const normalizedContent = content.trim();
  if (!normalizedContent || normalizedContent.length > 4000) return null;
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
