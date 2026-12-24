"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { sendNotification } from "@/lib/notifications";
import { canMessageUser } from "@/lib/messaging";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isClassTermProgressionEligible } from "@/lib/academic-terms";

const CLASS_ORDER = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];
const normalizeClass = (value: string) => value.trim().toLowerCase();
const classIndex = (value: string) => CLASS_ORDER.findIndex((item) => normalizeClass(item) === normalizeClass(value));
const PARENT_RESPONSE_WINDOW_DAYS = 1;

async function getReviewer(userId: string, role: string) {
  if (role === "ADMIN") return { teacherId: null as string | null };
  if (role !== "TEACHER") return null;
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId }, select: { id: true, isHeadTeacher: true } });
  return teacher?.isHeadTeacher ? { teacherId: teacher.id } : null;
}

async function sendLinkedMessage(senderId: string, receiverId: string, learnerId: string, content: string) {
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
  await prisma.conversationMember.createMany({
    data: [{ conversationId: conversation.id, userId: senderId }, { conversationId: conversation.id, userId: receiverId }],
    skipDuplicates: true,
  });
  await prisma.conversationMessage.create({ data: { conversationId: conversation.id, senderId, content, learnerId } });
  await prisma.conversation.update({ where: { id: conversation.id }, data: { updatedAt: new Date() } });
  return conversation.id;
}

async function notifyReviewers(title: string, message: string, link = "/admin/progressions") {
  const reviewers = await prisma.user.findMany({
    where: { status: "ACTIVE", OR: [{ role: "ADMIN" }, { role: "TEACHER", teacherProfile: { is: { isHeadTeacher: true } } }] },
    select: { id: true },
  });
  await Promise.all(reviewers.map(({ id }) => sendNotification(id, title, message, link)));
}

export async function submitLearnerProgressionRecommendationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");
  const learnerId = String(formData.get("learnerId") || "");
  const targetYearId = String(formData.get("targetYearId") || "");
  const type = String(formData.get("recommendationType") || "");
  const reason = String(formData.get("reason") || "").trim();
  const proposedClass = String(formData.get("proposedClassLevel") || "").trim();
  const proposedStream = String(formData.get("proposedStream") || "").trim() || null;
  if (!learnerId || !targetYearId || !reason || reason.length > 2000 || !["PROMOTE", "REPEAT"].includes(type)) {
    redirect("/teacher/progressions?error=invalid");
  }

  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id }, include: { classTeacherAssignment: true } });
  if (!teacher?.classTeacherAssignment || teacher.isHeadTeacher) redirect("/login");
  const learner = await prisma.learnerProfile.findFirst({
    where: {
      id: learnerId,
      status: "ACTIVE",
      classLevel: teacher.classTeacherAssignment.classLevel,
      ...(teacher.classTeacherAssignment.stream ? { stream: teacher.classTeacherAssignment.stream } : {}),
    },
    select: { id: true, classLevel: true, stream: true },
  });
  if (!learner) redirect("/teacher/progressions?error=out-of-scope");

  const [sourceYear, targetYear] = await Promise.all([
    prisma.academicYear.findFirst({ where: { isCurrent: true } }),
    prisma.academicYear.findUnique({ where: { id: targetYearId } }),
  ]);
  if (!sourceYear || !targetYear || targetYear.name <= sourceYear.name) redirect("/teacher/progressions?error=invalid-year");
  if (!(await isClassTermProgressionEligible(sourceYear.id, learner.classLevel, learner.stream))) redirect("/teacher/progressions?error=term-results-incomplete");

  const sourceIndex = classIndex(learner.classLevel);
  const proposedIndex = classIndex(proposedClass);
  if (type === "PROMOTE" && (sourceIndex < 0 || proposedIndex !== sourceIndex + 1)) {
    redirect("/teacher/progressions?error=next-class-only");
  }

  try {
    await prisma.learnerProgression.create({
      data: {
        learnerId,
        sourceAcademicYearId: sourceYear.id,
        targetAcademicYearId: targetYear.id,
        sourceClassLevel: learner.classLevel,
        sourceStream: learner.stream,
        proposedClassLevel: type === "REPEAT" ? learner.classLevel : proposedClass,
        proposedStream: type === "REPEAT" ? learner.stream : proposedStream,
        recommendationType: type,
        recommendationReason: reason,
        recommendedByTeacherId: teacher.id,
        status: "PENDING_REVIEW",
        events: { create: { actorUserId: user.id, eventType: "RECOMMENDATION_SUBMITTED", toStatus: "PENDING_REVIEW", reason } },
      },
    });
  } catch (error) {
    console.error("Could not submit progression recommendation", error);
    redirect("/teacher/progressions?error=duplicate-or-failed");
  }
  await notifyReviewers("New learner progression recommendation", "A class teacher submitted a learner progression recommendation for review.");
  revalidatePath("/teacher/progressions");
  revalidatePath("/admin/progressions");
}

export async function requestProgressionParentResponseAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const reviewer = await getReviewer(user.id, user.role);
  if (!reviewer) redirect("/login");
  const progressionId = String(formData.get("progressionId") || "");
  const progression = await prisma.learnerProgression.findUnique({
    where: { id: progressionId },
    include: { learner: { select: { firstName: true, lastName: true } }, targetAcademicYear: true },
  });
  if (!progression || progression.status !== "PENDING_REVIEW" || progression.recommendedByTeacherId === reviewer.teacherId) return;
  const message = `The school is reviewing the ${progression.recommendationType === "REPEAT" ? "repeating" : "promotion"} proposal for ${progression.learner.firstName} ${progression.learner.lastName}. Current class: ${progression.sourceClassLevel}. Proposed class for ${progression.targetAcademicYear.name}: ${progression.proposedClassLevel}. Reason: ${progression.recommendationReason}. Please respond in the Parent Portal.`;
  const guardianLinks = await prisma.learnerGuardian.findMany({
    where: { learnerId: progression.learnerId, guardian: { userId: { not: null } } },
    select: { guardian: { select: { userId: true } } },
  });
  const parents = [...new Set(guardianLinks.map((item) => item.guardian.userId).filter((id): id is string => Boolean(id)))];
  if (parents.length === 0) redirect((user.role === "ADMIN" ? "/admin/progressions" : "/teacher/progressions") + "?error=no-parent-account");
  const deadline = new Date(Date.now() + PARENT_RESPONSE_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  await prisma.$transaction(async (tx) => {
    const changed = await tx.learnerProgression.updateMany({
      where: { id: progressionId, status: "PENDING_REVIEW" },
      data: { status: "PENDING_PARENT_RESPONSE", parentResponseDeadline: deadline },
    });
    if (changed.count !== 1) throw new Error("Progression case has already changed.");
    await tx.notification.createMany({ data: parents.map((userId) => ({ userId, title: "Learner progression proposal", message, link: "/parent/progressions" })) });
    await tx.learnerProgressionEvent.create({ data: { progressionId, actorUserId: user.id, eventType: "PARENT_RESPONSE_REQUESTED", fromStatus: "PENDING_REVIEW", toStatus: "PENDING_PARENT_RESPONSE" } });
  });
  const chats = await Promise.all(parents.map((id) => sendLinkedMessage(user.id, id, progression.learnerId, message).catch(() => null)));
  const chatId = chats.find((id): id is string => Boolean(id));
  if (chatId) await prisma.learnerProgression.update({ where: { id: progressionId }, data: { conversationId: chatId } });
  revalidatePath("/admin/progressions");
  revalidatePath("/teacher/progressions");
  revalidatePath("/parent/progressions");
}

export async function submitProgressionParentResponseAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "PARENT") redirect("/login");
  const progressionId = String(formData.get("progressionId") || "");
  const response = String(formData.get("response") || "");
  const message = String(formData.get("message") || "").trim();
  if (!["AGREE", "DISAGREE", "DISCUSS"].includes(response) || message.length > 2000) return;
  const guardian = await prisma.guardianProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
  if (!guardian) redirect("/parent/progressions");
  const now = new Date();
  const progression = await prisma.learnerProgression.findFirst({
    where: { id: progressionId, status: { in: ["PENDING_PARENT_RESPONSE", "PARENT_RESPONDED"] }, parentResponseDeadline: { gt: now }, learner: { guardians: { some: { guardianId: guardian.id } } } },
    include: { learner: { select: { firstName: true, lastName: true } } },
  });
  if (!progression) redirect("/parent/progressions?error=not-available");
  const previousResponse = await prisma.learnerProgressionParentResponse.findFirst({ where: { progressionId, userId: user.id }, select: { id: true } });
  if (previousResponse) redirect("/parent/progressions?error=already-responded");

  try {
    await prisma.$transaction(async (tx) => {
      // Claim only an open response window. If a reviewer has already completed
      // the case, this conditional update returns zero and no response is stored.
      const claimed = await tx.learnerProgression.updateMany({
        where: {
          id: progressionId,
          status: { in: ["PENDING_PARENT_RESPONSE", "PARENT_RESPONDED"] },
          parentResponseDeadline: { gt: now },
        },
        data: { status: "PARENT_RESPONDED" },
      });
      if (claimed.count !== 1) throw new Error("Progression response window has closed.");

      // A database unique index on (progressionId, userId) makes this safe
      // even when the same parent submits twice at nearly the same time.
      await tx.learnerProgressionParentResponse.create({
        data: { progressionId, guardianId: guardian.id, userId: user.id, response, message: message || null },
      });
      await tx.learnerProgressionEvent.create({
        data: {
          progressionId,
          actorUserId: user.id,
          eventType: "PARENT_RESPONSE_RECEIVED",
          fromStatus: progression.status,
          toStatus: "PARENT_RESPONDED",
          reason: response,
        },
      });
    });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "P2002") redirect("/parent/progressions?error=already-responded");
    redirect("/parent/progressions?error=not-available");
  }
  await notifyReviewers("Parent progression response", `A parent response has been recorded for ${progression.learner.firstName} ${progression.learner.lastName}: ${response}.`);
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
  if (admin) await sendLinkedMessage(user.id, admin.id, progression.learnerId, `Parent response: ${response}. ${message}`).catch(() => null);
  revalidatePath("/parent/progressions");
  revalidatePath("/admin/progressions");
  revalidatePath("/teacher/progressions");
}

export async function decideLearnerProgressionAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const reviewer = await getReviewer(user.id, user.role);
  if (!reviewer) redirect("/login");
  const progressionId = String(formData.get("progressionId") || "");
  const decision = String(formData.get("decision") || "");
  const reason = String(formData.get("reason") || "").trim();
  const overrideReason = String(formData.get("overrideReason") || "").trim();
  if (!["APPROVE", "REJECT"].includes(decision)) return;
  const progression = await prisma.learnerProgression.findUnique({
    where: { id: progressionId },
    include: { parentResponses: { orderBy: { createdAt: "asc" } }, learner: true, targetAcademicYear: true },
  });
  if (!progression || !["PENDING_REVIEW", "PENDING_PARENT_RESPONSE", "PARENT_RESPONDED"].includes(progression.status)) return;
  if (decision === "APPROVE" && progression.status === "PENDING_REVIEW") return;
  if (decision === "APPROVE" && !(await isClassTermProgressionEligible(progression.sourceAcademicYearId, progression.sourceClassLevel, progression.sourceStream))) redirect((user.role === "ADMIN" ? "/admin/progressions" : "/teacher/progressions") + "?error=term-results-incomplete");
  if (progression.recommendedByTeacherId && progression.recommendedByTeacherId === reviewer.teacherId) return;
  const latestResponse = progression.parentResponses[progression.parentResponses.length - 1];
  const now = new Date();
  const reviewerPath = user.role === "ADMIN" ? "/admin/progressions" : "/teacher/progressions";
  if (decision === "APPROVE" && latestResponse?.response !== "AGREE" && (!progression.parentResponseDeadline || progression.parentResponseDeadline > now)) redirect(reviewerPath + "?error=response-window-open");
  if (decision === "APPROVE" && latestResponse?.response !== "AGREE" && !reason) redirect(reviewerPath + "?error=decision-reason-required");
  const hasDisagreement = progression.parentResponses.some((response) => response.response === "DISAGREE");
  if (decision === "APPROVE" && hasDisagreement && !overrideReason) redirect(reviewerPath + "?error=override-reason-required");
  if (decision === "REJECT" && !reason) redirect(reviewerPath + "?error=decision-reason-required");

  const guardianLinks = await prisma.learnerGuardian.findMany({
    where: { learnerId: progression.learnerId, guardian: { userId: { not: null } } },
    select: { guardian: { select: { userId: true } } },
  });
  const parents = [...new Set(guardianLinks.map((item) => item.guardian.userId).filter((id): id is string => Boolean(id)))];
  const nextStatus = decision === "APPROVE" ? "APPROVED" : "REJECTED";
  const decisionReason = decision === "APPROVE" ? (overrideReason || reason || "Parent agreed") : reason;
  let decisionFailed = false;
  try {
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.learnerProgression.updateMany({
      where: { id: progressionId, status: progression.status, updatedAt: progression.updatedAt },
      data: { status: nextStatus },
    });
    if (claimed.count !== 1) throw new Error("Progression case has already changed.");
    if (decision === "APPROVE") {
      const existingEnrollment = await tx.enrollment.findUnique({
        where: { learnerId_academicYearId: { learnerId: progression.learnerId, academicYearId: progression.targetAcademicYearId } },
        select: { id: true, classLevel: true, stream: true },
      });
      if (existingEnrollment) throw new Error("A target-year enrolment already exists; it must be reviewed before this progression can be approved.");
      await tx.enrollment.create({
        data: { learnerId: progression.learnerId, academicYearId: progression.targetAcademicYearId, classLevel: progression.proposedClassLevel, stream: progression.proposedStream, status: "ACTIVE" },
      });
      if (progression.targetAcademicYear.isCurrent) {
        await tx.learnerProfile.update({ where: { id: progression.learnerId }, data: { classLevel: progression.proposedClassLevel, stream: progression.proposedStream, status: "ACTIVE" } });
      }
    }
    await tx.learnerProgression.update({
      where: { id: progressionId },
      data: {
        status: nextStatus,
        finalDecision: decision === "APPROVE" ? (progression.recommendationType === "REPEAT" ? "APPROVED_REPEAT" : "APPROVED_PROMOTION") : "REJECTED",
        finalClassLevel: decision === "APPROVE" ? progression.proposedClassLevel : null,
        finalStream: decision === "APPROVE" ? progression.proposedStream : null,
        approvedByUserId: user.id,
        approvedAt: now,
        approvalReason: reason || null,
        overrideReason: overrideReason || null,
        completedAt: now,
        events: { create: { actorUserId: user.id, eventType: decision === "APPROVE" ? "PROGRESSION_APPROVED" : "PROGRESSION_REJECTED", fromStatus: progression.status, toStatus: nextStatus, reason: decisionReason } },
      },
    });
    if (parents.length) {
      const parentDecisionMessage = decision === "APPROVE"
        ? `The school approved the ${progression.recommendationType === "REPEAT" ? "repeating" : "promotion"} proposal for ${progression.learner.firstName} ${progression.learner.lastName}. Final class for ${progression.targetAcademicYear.name}: ${progression.proposedClassLevel}. ${decisionReason}`
        : `The school did not approve the progression proposal for ${progression.learner.firstName} ${progression.learner.lastName}. Reason: ${reason}`;
      await tx.notification.createMany({ data: parents.map((userId) => ({ userId, title: "Learner progression decision", message: parentDecisionMessage, link: "/parent/progressions" })) });
    }
  });
  } catch (error) {
    console.error("Could not complete progression decision", error);
    decisionFailed = true;
  }
  if (decisionFailed) redirect((user.role === "ADMIN" ? "/admin/progressions" : "/teacher/progressions") + "?error=decision-conflict");

  const decisionMessage = decision === "APPROVE"
    ? `The school approved the ${progression.recommendationType === "REPEAT" ? "repeating" : "promotion"} proposal for ${progression.learner.firstName} ${progression.learner.lastName}. Final class for ${progression.targetAcademicYear.name}: ${progression.proposedClassLevel}. ${decisionReason}`
    : `The school did not approve the progression proposal for ${progression.learner.firstName} ${progression.learner.lastName}. Reason: ${reason}`;
  await Promise.all(parents.map((id) => sendLinkedMessage(user.id, id, progression.learnerId, decisionMessage).catch(() => null)));
  revalidatePath("/admin/progressions");
  revalidatePath("/teacher/progressions");
  revalidatePath("/parent/progressions");
  revalidatePath("/admin/learners");
}

export async function returnProgressionForRevisionAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const reviewer = await getReviewer(user.id, user.role);
  if (!reviewer) redirect("/login");
  const progressionId = String(formData.get("progressionId") || "");
  const reason = String(formData.get("reason") || "").trim();
  if (!reason) return;
  const progression = await prisma.learnerProgression.findUnique({ where: { id: progressionId }, include: { recommendedByTeacher: { select: { userId: true } }, learner: { select: { firstName: true, lastName: true } } } });
  if (!progression || progression.status !== "PENDING_REVIEW" || progression.recommendedByTeacherId === reviewer.teacherId) return;
  await prisma.learnerProgression.update({
    where: { id: progressionId },
    data: { status: "RETURNED", events: { create: { actorUserId: user.id, eventType: "PROGRESSION_RETURNED", fromStatus: progression.status, toStatus: "RETURNED", reason } } },
  });
  if (progression.recommendedByTeacher?.userId) await sendNotification(progression.recommendedByTeacher.userId, "Recommendation returned for revision", "The progression recommendation for " + progression.learner.firstName + " " + progression.learner.lastName + " was returned with feedback: " + reason, "/teacher/progressions");
  revalidatePath("/admin/progressions");
  revalidatePath("/teacher/progressions");
}

export async function reviseReturnedProgressionAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");
  const progressionId = String(formData.get("progressionId") || "");
  const type = String(formData.get("recommendationType") || "");
  const reason = String(formData.get("reason") || "").trim();
  const proposedClass = String(formData.get("proposedClassLevel") || "").trim();
  const proposedStream = String(formData.get("proposedStream") || "").trim() || null;
  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id }, include: { classTeacherAssignment: true } });
  const progression = await prisma.learnerProgression.findUnique({ where: { id: progressionId }, include: { learner: true } });
  if (!teacher?.classTeacherAssignment || teacher.isHeadTeacher || !progression || progression.recommendedByTeacherId !== teacher.id || progression.status !== "RETURNED" || !reason || !["PROMOTE", "REPEAT"].includes(type)) return;
  if (!(await isClassTermProgressionEligible(progression.sourceAcademicYearId, progression.sourceClassLevel, progression.sourceStream))) redirect("/teacher/progressions?error=term-results-incomplete");
  if (progression.learner.classLevel !== teacher.classTeacherAssignment.classLevel || (teacher.classTeacherAssignment.stream && progression.learner.stream !== teacher.classTeacherAssignment.stream)) return;
  const sourceIndex = classIndex(progression.sourceClassLevel);
  const proposedIndex = classIndex(proposedClass);
  if (type === "PROMOTE" && (sourceIndex < 0 || proposedIndex !== sourceIndex + 1)) return;
  await prisma.learnerProgression.update({
    where: { id: progressionId },
    data: {
      recommendationType: type,
      proposedClassLevel: type === "REPEAT" ? progression.sourceClassLevel : proposedClass,
      proposedStream: type === "REPEAT" ? progression.sourceStream : proposedStream,
      recommendationReason: reason,
      status: "PENDING_REVIEW",
      events: { create: { actorUserId: user.id, eventType: "RECOMMENDATION_REVISED", fromStatus: "RETURNED", toStatus: "PENDING_REVIEW", reason } },
    },
  });
  revalidatePath("/teacher/progressions");
  revalidatePath("/admin/progressions");
}
