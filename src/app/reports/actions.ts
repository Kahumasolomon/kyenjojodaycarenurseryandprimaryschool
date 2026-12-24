"use server";

import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { isPrimaryClass } from "@/lib/ple-grading";

async function getEarlyYearsReportContext(formData: FormData) {
  const learnerId = String(formData.get("learnerId") || "");
  const academicTermId = String(formData.get("academicTermId") || "");
  if (!learnerId || !academicTermId) return null;

  const [learner, term] = await Promise.all([
    prisma.learnerProfile.findUnique({
      where: { id: learnerId },
      select: {
        id: true,
        classLevel: true,
        stream: true,
        enrollments: { where: { academicYearId: { not: "" } }, select: { academicYearId: true, classLevel: true, stream: true } },
        progressions: {
          select: {
            sourceAcademicYearId: true,
            targetAcademicYearId: true,
            sourceClassLevel: true,
            sourceStream: true,
            finalClassLevel: true,
            finalStream: true,
            status: true,
          },
        },
      },
    }),
    prisma.academicTerm.findUnique({ where: { id: academicTermId }, select: { id: true, name: true, status: true, academicYearId: true } }),
  ]);
  if (!learner || !term) return null;

  const enrollment = learner.enrollments.find((item) => item.academicYearId === term.academicYearId);
  const progression = learner.progressions.find((item) =>
    item.targetAcademicYearId === term.academicYearId || item.sourceAcademicYearId === term.academicYearId
  );
  const classLevel = enrollment?.classLevel
    || (progression?.targetAcademicYearId === term.academicYearId && progression.status === "APPROVED"
      ? progression.finalClassLevel
      : progression?.sourceClassLevel)
    || learner.classLevel;
  const stream = enrollment?.stream
    ?? (progression?.targetAcademicYearId === term.academicYearId && progression.status === "APPROVED"
      ? progression.finalStream
      : progression?.sourceStream)
    ?? learner.stream;

  if (isPrimaryClass(classLevel)) return null;
  return { learner, term, classLevel, stream };
}

async function canEditReportComment(userId: string, role: string, commentType: string, classLevel: string, stream: string | null) {
  if (role === "ADMIN") return true;
  if (role !== "TEACHER") return false;
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: { isHeadTeacher: true, classTeacherAssignment: { select: { classLevel: true, stream: true } } },
  });
  if (!teacher) return false;
  if (commentType === "headTeacher") return teacher.isHeadTeacher;
  const assignment = teacher.classTeacherAssignment;
  return !!assignment && assignment.classLevel === classLevel
    && (!assignment.stream || assignment.stream === stream);
}

export async function saveEarlyYearsReportCommentAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const commentType = String(formData.get("commentType") || "");
  const comment = String(formData.get("comment") || "").trim();
  const context = await getEarlyYearsReportContext(formData);
  if (!context || !["classTeacher", "headTeacher"].includes(commentType) || comment.length > 700) return;

  const allowed = await canEditReportComment(user.id, user.role, commentType, context.classLevel, context.stream);
  if (!allowed) return;

  const commentField = commentType === "classTeacher" ? "classTeacherComment" : "headTeacherComment";
  await prisma.reportCardRecord.upsert({
    where: { learnerId_academicTermId: { learnerId: context.learner.id, academicTermId: context.term.id } },
    create: {
      learnerId: context.learner.id,
      academicTermId: context.term.id,
      classLevel: context.classLevel,
      stream: context.stream,
      [commentField]: comment || null,
      updatedByUserId: user.id,
    },
    update: {
      classLevel: context.classLevel,
      stream: context.stream,
      [commentField]: comment || null,
      updatedByUserId: user.id,
    },
  });
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: commentType === "classTeacher" ? "EARLY_REPORT_CLASS_COMMENT" : "EARLY_REPORT_HEAD_COMMENT",
      details: JSON.stringify({ learnerId: context.learner.id, academicTermId: context.term.id, classLevel: context.classLevel, comment }),
    },
  });
  revalidatePath("/reports/" + context.learner.id);
  revalidatePath("/teacher/report-cards");
  redirect("/reports/" + context.learner.id + "?termId=" + context.term.id + "&assessment=End%20of%20Term&saved=1");
}

export async function issueEarlyYearsReportVerificationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !["ADMIN", "TEACHER"].includes(user.role)) redirect("/login");

  const context = await getEarlyYearsReportContext(formData);
  if (!context || context.term.name !== "Term 3" || context.term.status !== "COMPLETED") return;
  if (user.role === "TEACHER") {
    const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id }, select: { isHeadTeacher: true } });
    if (!teacher?.isHeadTeacher) return;
  }

  const subjects = await prisma.classSubject.findMany({
    where: { classLevel: context.classLevel },
    select: { subjectId: true },
  });
  if (!subjects.length) return;
  const exams = await prisma.exam.findMany({
    where: {
      academicTermId: context.term.id,
      name: "End of Term",
      classLevel: context.classLevel,
      stream: context.stream || "",
      subjectId: { in: subjects.map((item) => item.subjectId) },
    },
    select: { id: true, subjectId: true },
  });
  const examBySubject = new Map(exams.map((exam) => [exam.subjectId, exam.id]));
  const requiredExamIds = subjects.map((subject) => examBySubject.get(subject.subjectId));
  if (requiredExamIds.some((id) => !id)) return;
  const marks = await prisma.mark.findMany({
    where: {
      learnerId: context.learner.id,
      examId: { in: requiredExamIds as string[] },
      approvalStatus: "APPROVED",
      changeRequests: { none: { status: "PENDING" } },
    },
    select: { id: true },
  });
  if (marks.length !== requiredExamIds.length) return;

  const token = randomBytes(32).toString("hex");
  await prisma.reportCardRecord.upsert({
    where: { learnerId_academicTermId: { learnerId: context.learner.id, academicTermId: context.term.id } },
    create: {
      learnerId: context.learner.id,
      academicTermId: context.term.id,
      classLevel: context.classLevel,
      stream: context.stream,
      verificationToken: token,
      verificationStatus: "ISSUED",
      issuedAt: new Date(),
      issuedByUserId: user.id,
      updatedByUserId: user.id,
    },
    update: {
      classLevel: context.classLevel,
      stream: context.stream,
      verificationToken: token,
      verificationStatus: "ISSUED",
      issuedAt: new Date(),
      revokedAt: null,
      issuedByUserId: user.id,
      updatedByUserId: user.id,
    },
  });
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "EARLY_REPORT_QR_ISSUED",
      details: JSON.stringify({ learnerId: context.learner.id, academicTermId: context.term.id, classLevel: context.classLevel }),
    },
  });
  revalidatePath("/reports/" + context.learner.id);
  redirect("/reports/" + context.learner.id + "?termId=" + context.term.id + "&assessment=End%20of%20Term&issued=1");
}

export async function revokeEarlyYearsReportVerificationAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !["ADMIN", "TEACHER"].includes(user.role)) redirect("/login");
  if (user.role === "TEACHER") {
    const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id }, select: { isHeadTeacher: true } });
    if (!teacher?.isHeadTeacher) return;
  }

  const context = await getEarlyYearsReportContext(formData);
  if (!context) return;
  const record = await prisma.reportCardRecord.findUnique({
    where: { learnerId_academicTermId: { learnerId: context.learner.id, academicTermId: context.term.id } },
    select: { id: true, verificationToken: true, verificationStatus: true },
  });
  if (!record || !record.verificationToken || record.verificationStatus !== "ISSUED") return;

  await prisma.reportCardRecord.update({
    where: { id: record.id },
    data: { verificationStatus: "REVOKED", revokedAt: new Date(), updatedByUserId: user.id },
  });
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "EARLY_REPORT_QR_REVOKED",
      details: JSON.stringify({ learnerId: context.learner.id, academicTermId: context.term.id }),
    },
  });
  revalidatePath("/reports/" + context.learner.id);
  redirect("/reports/" + context.learner.id + "?termId=" + context.term.id + "&assessment=End%20of%20Term&revoked=1");
}
