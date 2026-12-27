import { prisma } from "@/lib/db";

async function syncMembers(conversationId: string, desiredIds: string[]) {
  const desired = [...new Set(desiredIds.filter(Boolean))];
  const existing = await prisma.conversationMember.findMany({ where: { conversationId }, select: { userId: true, hiddenAt: true } });
  const existingSet = new Set(existing.map((member) => member.userId));
  const desiredSet = new Set(desired);
  const addIds = desired.filter((id) => !existingSet.has(id));
  const restoreIds = existing.filter((member) => desiredSet.has(member.userId) && member.hiddenAt).map((member) => member.userId);
  const removeIds = existing.map((member) => member.userId).filter((id) => !desiredSet.has(id));
  if (addIds.length) await prisma.conversationMember.createMany({ data: addIds.map((userId) => ({ conversationId, userId })), skipDuplicates: true });
  if (restoreIds.length) await prisma.conversationMember.updateMany({ where: { conversationId, userId: { in: restoreIds } }, data: { hiddenAt: null } });
  // Keep membership rows as historical records. hiddenAt revokes current
  // access while preserving the member's link to the conversation history.
  if (removeIds.length) await prisma.conversationMember.updateMany({
    where: { conversationId, userId: { in: removeIds }, hiddenAt: null },
    data: { hiddenAt: new Date() },
  });
  if (addIds.length || restoreIds.length || removeIds.length) await prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
}

async function ensureGroup(key: string, title: string, adminId: string, memberIds: string[]) {
  const group = await prisma.conversation.upsert({
    where: { systemGroupKey: key },
    create: { type: "GROUP", title, createdById: adminId, systemGroupKey: key },
    update: {},
  });
  if (group.title !== title) await prisma.conversation.update({ where: { id: group.id }, data: { title } });
  await syncMembers(group.id, memberIds);
}

/** Keep class and school community groups linked to the live learner/guardian and teacher assignment records. */
export async function ensureSchoolCommunicationGroups() {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
  const adminId = admins[0]?.id;
  if (!adminId) return "no-active-admin";
  const [learners, classTeachers, subjectTeachers, guardianLinks, headTeachers, schoolUsers] = await Promise.all([
    prisma.learnerProfile.findMany({ where: { status: "ACTIVE" }, select: { classLevel: true, stream: true }, distinct: ["classLevel", "stream"] }),
    prisma.classTeacherAssignment.findMany({ select: { classLevel: true, stream: true, teacher: { select: { userId: true, user: { select: { status: true, role: true } } } } } }),
    prisma.teacherSubjectAssignment.findMany({ select: { classLevel: true, stream: true, teacher: { select: { userId: true, user: { select: { status: true, role: true } } } } } }),
    prisma.learnerGuardian.findMany({ where: { learner: { is: { status: "ACTIVE" } } }, select: { learner: { select: { classLevel: true, stream: true } }, guardian: { select: { userId: true, user: { select: { role: true, status: true } } } } } }),
    prisma.teacherProfile.findMany({ where: { isHeadTeacher: true, user: { is: { status: "ACTIVE" } } }, select: { userId: true } }),
    prisma.user.findMany({ where: { status: "ACTIVE", role: { in: ["ADMIN", "TEACHER", "PARENT", "BURSAR", "OTHER_STAFF", "SUB_ADMIN"] } }, select: { id: true } }),
  ]);
  const classes = new Map<string, { classLevel: string; stream: string }>();
  for (const item of [...learners, ...classTeachers, ...subjectTeachers]) {
    const stream = (item.stream ?? "").trim();
    const key = item.classLevel + "::" + stream;
    classes.set(key, { classLevel: item.classLevel, stream });
  }
  const schoolIds = schoolUsers.map((user) => user.id);
  await ensureGroup("school:all", "School Community", adminId, schoolIds);
  for (const { classLevel, stream } of classes.values()) {
    const key = "class:" + encodeURIComponent(classLevel) + ":" + encodeURIComponent(stream || "ALL");
    const title = classLevel + (stream ? " · " + stream : "") + " Parents & Teachers";
    const parentIds = guardianLinks.filter((link) =>
      link.learner.classLevel === classLevel && (link.learner.stream ?? "").trim() === stream &&
      link.guardian.userId && link.guardian.user?.role === "PARENT" && link.guardian.user.status === "ACTIVE"
    ).map((link) => link.guardian.userId as string);
    const teacherIds = [
      ...classTeachers.filter((item) => item.classLevel === classLevel && item.teacher.user?.status === "ACTIVE" && item.teacher.user?.role === "TEACHER" && ((item.stream ?? "").trim() === stream || Boolean(stream && !(item.stream ?? "").trim()))).map((item) => item.teacher.userId),
      ...subjectTeachers.filter((item) => item.classLevel === classLevel && item.teacher.user?.status === "ACTIVE" && item.teacher.user?.role === "TEACHER" && ((item.stream ?? "").trim() === stream || Boolean(stream && !(item.stream ?? "").trim()))).map((item) => item.teacher.userId),
      ...headTeachers.map((teacher) => teacher.userId),
    ].filter((id): id is string => Boolean(id));
    await ensureGroup(key, title, adminId, [...schoolIds.filter((id) => admins.some((admin) => admin.id === id)), ...parentIds, ...teacherIds]);
  }
  return "synced";
}
