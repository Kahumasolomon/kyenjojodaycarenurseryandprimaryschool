"use server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function getAuthorizedTeacher(userId: string) {
  return prisma.teacherProfile.findUnique({
    where: { userId },
    include: { subjectAssignments: true, classTeacherAssignment: true },
  });
}

async function canManageClassSubject(
  teacher: NonNullable<Awaited<ReturnType<typeof getAuthorizedTeacher>>>,
  classLevel: string,
  subjectId: string,
  stream: string,
) {
  const allocated = await prisma.classSubject.findFirst({ where: { classLevel, subjectId } });
  if (!allocated) return false;
  if (teacher.isHeadTeacher) return true;
  const subjectAssignment = teacher.subjectAssignments.some((item) =>
    item.subjectId === subjectId &&
    item.classLevel === classLevel &&
    ((item.stream || "") === stream || (item.stream || "") === "")
  );
  const classTeacher = teacher.classTeacherAssignment?.classLevel === classLevel &&
    (!teacher.classTeacherAssignment.stream || teacher.classTeacherAssignment.stream === stream);
  return subjectAssignment || classTeacher;
}

function isClassTeacherFor(
  teacher: NonNullable<Awaited<ReturnType<typeof getAuthorizedTeacher>>>,
  classLevel: string,
  stream: string,
) {
  return teacher.classTeacherAssignment?.classLevel === classLevel &&
    (!teacher.classTeacherAssignment.stream || teacher.classTeacherAssignment.stream === stream);
}

async function writeMarkAudit(userId: string, action: string, details: Record<string, unknown>) {
  await prisma.$transaction(async (tx) => {
    const entry = await tx.auditLog.create({
      data: { userId, action, details: JSON.stringify(details) },
      select: { id: true },
    });
    const actor = await tx.user.findUnique({ where: { id: userId }, select: { role: true, name: true } });
    if (actor && actor.role !== "ADMIN") {
      const admins = await tx.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true } });
      if (admins.length) {
        await tx.notification.createMany({
          data: admins.map(({ id }) => ({
            userId: id,
            title: "Audit activity recorded",
            message: `${actor.name} (${actor.role}) performed ${action}. Open the audit entry to review the recorded details.`,
            link: `/admin/audit?highlight=${entry.id}`,
          })),
        });
      }
    }
  });
}

function refreshMarks() {
  revalidatePath("/teacher/marks");
  revalidatePath("/teacher/report-cards");
  revalidatePath("/admin/exams");
}

export async function saveMarksAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;
  const teacher = await getAuthorizedTeacher(user.id);
  if (!teacher) return;

  const examId = String(formData.get("examId") || "");
  const subjectId = String(formData.get("subjectId") || "");
  const classLevel = String(formData.get("classLevel") || "");
  const stream = String(formData.get("stream") || "");
  if (!examId || !subjectId || !classLevel) return;

  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    select: { id: true, name: true, academicTermId: true, classLevel: true, subjectId: true, stream: true },
  });
  if (!exam ||
    !["Beginning of Term", "Mid-Term", "End of Term"].includes(exam.name) ||
    !exam.academicTermId ||
    exam.classLevel !== classLevel ||
    exam.subjectId !== subjectId ||
    (exam.stream !== "" && exam.stream !== stream) ||
    !(await canManageClassSubject(teacher, classLevel, subjectId, stream))) return;

  const learnerQuery = String(formData.get("learnerQuery") || "");
  const learnerIds = Array.from(new Set(formData.getAll("learnerIds").map(String)));
  if (learnerIds.length !== 1 || learnerIds[0] !== String(formData.get("learnerId") || "")) return;
  const learners = await prisma.learnerProfile.findMany({
    where: { id: { in: learnerIds }, classLevel, status: "ACTIVE", ...(stream ? { stream } : {}) },
    select: { id: true },
  });
  if (learners.length !== learnerIds.length) return;

  const mayApproveDirectly = teacher.isHeadTeacher || isClassTeacherFor(teacher, classLevel, stream);

  for (const { id: learnerId } of learners) {
    const scoreRaw = String(formData.get(`score_${learnerId}`) ?? "").trim();
    if (scoreRaw === "") continue;
    const score = Number(scoreRaw);
    if (!Number.isInteger(score) || score < 0 || score > 100) continue;

    const existing = await prisma.mark.findUnique({
      where: { examId_subjectId_learnerId: { examId, subjectId, learnerId } },
      select: { id: true, score: true, teacherId: true, approvalStatus: true },
    });

    if (mayApproveDirectly) {
      await prisma.mark.upsert({
        where: { examId_subjectId_learnerId: { examId, subjectId, learnerId } },
        update: {
          score, teacherId: teacher.id, approvalStatus: "APPROVED",
          submittedAt: new Date(), reviewedAt: new Date(), reviewedByUserId: user.id,
          reviewNote: "Updated directly by class teacher or Head Teacher.",
        },
        create: {
          examId, subjectId, learnerId, score, teacherId: teacher.id,
          approvalStatus: "APPROVED", reviewedAt: new Date(), reviewedByUserId: user.id,
          reviewNote: "Entered directly by class teacher or Head Teacher.",
        },
      });
      await writeMarkAudit(user.id, "MARK_DIRECT_EDIT", { learnerId, examId, subjectId, score, role: teacher.isHeadTeacher ? "HEAD_TEACHER" : "CLASS_TEACHER" });
      continue;
    }

    if (!existing) {
      await prisma.mark.create({
        data: { examId, subjectId, learnerId, score, teacherId: teacher.id, approvalStatus: "PENDING" },
      });
      await writeMarkAudit(user.id, "MARK_SUBMITTED_FOR_APPROVAL", { learnerId, examId, subjectId, score });
    } else if (existing.approvalStatus === "DECLINED") {
      await prisma.mark.update({
        where: { id: existing.id },
        data: { score, teacherId: teacher.id, approvalStatus: "PENDING", submittedAt: new Date(), reviewedAt: null, reviewedByUserId: null, reviewNote: null },
      });
    } else if (existing.approvalStatus === "PENDING" && existing.teacherId === teacher.id) {
      await prisma.mark.update({ where: { id: existing.id }, data: { score, submittedAt: new Date() } });
    } else if (existing.score !== score) {
      const pending = await prisma.markChangeRequest.findFirst({
        where: { markId: existing.id, status: "PENDING" },
        select: { id: true },
      });
      if (!pending) {
        await prisma.markChangeRequest.create({
          data: { markId: existing.id, proposedScore: score, requestedByTeacherId: teacher.id },
        });
        await writeMarkAudit(user.id, "MARK_CHANGE_REQUESTED", { markId: existing.id, learnerId, examId, subjectId, oldScore: existing.score, proposedScore: score });
      }
    }
  }

  refreshMarks();
  redirect(`/teacher/marks?classLevel=${encodeURIComponent(classLevel)}&stream=${encodeURIComponent(stream)}&subjectId=${encodeURIComponent(subjectId)}&examId=${encodeURIComponent(examId)}&learnerQuery=${encodeURIComponent(learnerQuery)}&learnerId=${encodeURIComponent(learnerIds[0])}&saved=1`);
}

async function canReviewClassMarks(userId: string, classLevel: string, stream: string) {
  const teacher = await getAuthorizedTeacher(userId);
  if (!teacher) return false;
  return teacher.isHeadTeacher || isClassTeacherFor(teacher, classLevel, stream);
}

export async function reviewMarkAction(markId: string, decision: "APPROVED" | "DECLINED", note: string | FormData = "") {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;
  const mark = await prisma.mark.findUnique({
    where: { id: markId },
    include: { learner: { select: { classLevel: true, stream: true } } },
  });
  if (!mark) return;
  const stream = mark.learner.stream || "";
  if (!(await canReviewClassMarks(user.id, mark.learner.classLevel, stream))) {
    return;
  }
  if (mark.approvalStatus !== "PENDING") return;

  await prisma.mark.update({
    where: { id: mark.id },
    data: {
      approvalStatus: decision,
      reviewedAt: new Date(),
      reviewedByUserId: user.id,
      reviewNote: (typeof note === "string" ? note : String(note.get("note") || "")).trim() || null,
    },
  });
  await writeMarkAudit(user.id, decision === "APPROVED" ? "MARK_APPROVED" : "MARK_DECLINED", { markId: mark.id, score: mark.score, decision });
  refreshMarks();
  return;
}

export async function reviewMarkChangeAction(requestId: string, decision: "APPROVED" | "DECLINED", note: string | FormData = "") {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return;
  const request = await prisma.markChangeRequest.findUnique({
    where: { id: requestId },
    include: { mark: { include: { learner: { select: { classLevel: true, stream: true } } } } },
  });
  if (!request || request.status !== "PENDING") return;
  const stream = request.mark.learner.stream || "";
  if (!(await canReviewClassMarks(user.id, request.mark.learner.classLevel, stream))) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    if (decision === "APPROVED") {
      await tx.mark.update({
        where: { id: request.markId },
        data: {
          score: request.proposedScore,
          approvalStatus: "APPROVED",
          reviewedAt: new Date(),
          reviewedByUserId: user.id,
          reviewNote: (typeof note === "string" ? note : String(note.get("note") || "")).trim() || "Subject-teacher mark change approved.",
        },
      });
    }
    await tx.markChangeRequest.update({
      where: { id: request.id },
      data: {
        status: decision,
        reviewedAt: new Date(),
        reviewedByUserId: user.id,
        reviewNote: (typeof note === "string" ? note : String(note.get("note") || "")).trim() || null,
      },
    });
  });
  await writeMarkAudit(user.id, decision === "APPROVED" ? "MARK_CHANGE_APPROVED" : "MARK_CHANGE_DECLINED", { markId: request.markId, requestId: request.id, oldScore: request.mark.score, proposedScore: request.proposedScore, decision });
  refreshMarks();
  return;
}

export async function deleteMarkAction(markId: string) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") return { success: false, error: "Please sign in again." };
  const teacher = await getAuthorizedTeacher(user.id);
  if (!teacher) return { success: false, error: "Teacher account not found." };

  const mark = await prisma.mark.findUnique({
    where: { id: markId },
    include: { learner: { select: { classLevel: true, stream: true, status: true } } },
  });
  if (!mark) return { success: false, error: "This mark no longer exists." };
  const stream = mark.learner.stream || "";
  if (!teacher.isHeadTeacher && !isClassTeacherFor(teacher, mark.learner.classLevel, stream)) {
    return { success: false, error: "Only the class teacher or Head Teacher can delete a submitted mark." };
  }

  await prisma.mark.delete({ where: { id: mark.id } });
  await writeMarkAudit(user.id, "MARK_DELETED", { markId: mark.id, learnerId: mark.learnerId, examId: mark.examId, subjectId: mark.subjectId, score: mark.score });
  refreshMarks();
  return { success: true };
}
