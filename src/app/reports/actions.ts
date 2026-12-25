"use server";

import { randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { createDirectConversationMessage } from "@/lib/messaging";
import { isPrimaryClass } from "@/lib/ple-grading";

async function getReportVerificationContext(formData: FormData) {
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

  return { learner, term, classLevel, stream };
}

async function getEarlyYearsReportContext(formData: FormData) {
  const context = await getReportVerificationContext(formData);
  return context && !isPrimaryClass(context.classLevel) ? context : null;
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

  const context = await getReportVerificationContext(formData);
  if (!context || context.term.status !== "COMPLETED") return;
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

  const context = await getReportVerificationContext(formData);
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


async function getReportScope(learnerId: string, academicTermId: string) {
  if (!learnerId || !academicTermId) return null;
  const [learner, term] = await Promise.all([
    prisma.learnerProfile.findUnique({
      where: { id: learnerId },
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
        classLevel: true,
        stream: true,
        enrollments: { select: { academicYearId: true, classLevel: true, stream: true } },
        progressions: { select: { sourceAcademicYearId: true, targetAcademicYearId: true, sourceClassLevel: true, sourceStream: true, finalClassLevel: true, finalStream: true, status: true } },
      },
    }),
    prisma.academicTerm.findUnique({ where: { id: academicTermId }, include: { academicYear: { select: { name: true } } } }),
  ]);
  if (!learner || !term) return null;
  const enrollment = learner.enrollments.find((item) => item.academicYearId === term.academicYearId);
  const progression = learner.progressions.find((item) => item.targetAcademicYearId === term.academicYearId)
    || learner.progressions.find((item) => item.sourceAcademicYearId === term.academicYearId);
  const classLevel = enrollment?.classLevel
    || (progression?.targetAcademicYearId === term.academicYearId && progression.status === "APPROVED" ? progression.finalClassLevel : progression?.sourceClassLevel)
    || learner.classLevel;
  const stream = enrollment?.stream
    ?? (progression?.targetAcademicYearId === term.academicYearId && progression.status === "APPROVED" ? progression.finalStream : progression?.sourceStream)
    ?? learner.stream;
  return { learner, term, classLevel, stream };
}

async function canShareReport(userId: string, role: string, classLevel: string, stream: string | null) {
  if (role === "ADMIN") return true;
  if (role !== "TEACHER") return false;
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: { isHeadTeacher: true, classTeacherAssignment: { select: { classLevel: true, stream: true } } },
  });
  if (teacher?.isHeadTeacher) return true;
  const assignment = teacher?.classTeacherAssignment;
  return !!assignment && assignment.classLevel === classLevel && (!assignment.stream || assignment.stream === stream);
}

export async function shareReportLinkWithParentsAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !["ADMIN", "TEACHER"].includes(user.role)) redirect("/login");
  const learnerId = String(formData.get("learnerId") || "");
  const academicTermId = String(formData.get("academicTermId") || "");
  const assessment = String(formData.get("assessment") || "End of Term");
  if (!["Beginning of Term", "Mid-Term", "End of Term"].includes(assessment)) return;
  const context = await getReportScope(learnerId, academicTermId);
  if (!context || !(await canShareReport(user.id, user.role, context.classLevel, context.stream))) return;

  const guardians = await prisma.learnerGuardian.findMany({
    where: { learnerId, guardian: { userId: { not: null } } },
    select: { guardian: { select: { userId: true } } },
  });
  const parentIds = [...new Set(guardians.map((item) => item.guardian.userId).filter((id): id is string => Boolean(id)))];
  const reportUrl = new URL(
    "/reports/" + learnerId + "?termId=" + academicTermId + "&assessment=" + encodeURIComponent(assessment),
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.kyenjojodaycarenurseryandprimaryschool.online"
  ).toString();
  const learnerName = [context.learner.firstName, context.learner.middleName, context.learner.lastName].filter(Boolean).join(" ");
  const content = "The school has shared the " + assessment + " report for " + learnerName + " (" + context.classLevel + ", " + context.term.academicYear.name + " · " + context.term.name + "). Open the report after signing in to the Parent Portal:\n" + reportUrl;
  const results = await Promise.all(parentIds.map((parentId) => createDirectConversationMessage(user.id, parentId, content).catch(() => null)));
  const sharedCount = results.filter(Boolean).length;
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "REPORT_LINK_SHARED_WITH_PARENTS",
      details: JSON.stringify({ learnerId, academicTermId, assessment, sharedParentAccounts: sharedCount }),
    },
  });
  revalidatePath("/messages");
  revalidatePath("/reports/" + learnerId);
  redirect("/reports/" + learnerId + "?termId=" + academicTermId + "&assessment=" + encodeURIComponent(assessment) + "&shared=" + sharedCount);
}

export async function shareClassReportLinksWithParentsAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || !["ADMIN", "TEACHER"].includes(user.role)) redirect("/login");
  const classLevel = String(formData.get("classLevel") || "");
  const academicTermId = String(formData.get("academicTermId") || "");
  const assessment = String(formData.get("assessment") || "End of Term");
  if (!classLevel || !academicTermId || !["Beginning of Term", "Mid-Term", "End of Term"].includes(assessment)) return;
  const term = await prisma.academicTerm.findUnique({
    where: { id: academicTermId },
    include: { academicYear: { select: { name: true, isCurrent: true } } },
  });
  if (!term) return;

  const teacher = user.role === "TEACHER"
    ? await prisma.teacherProfile.findUnique({ where: { userId: user.id }, select: { isHeadTeacher: true, classTeacherAssignment: { select: { classLevel: true, stream: true } } } })
    : null;
  const canShareClass = user.role === "ADMIN" || !!teacher?.isHeadTeacher || teacher?.classTeacherAssignment?.classLevel === classLevel;
  if (!canShareClass) return;
  const streamFilter = teacher && !teacher.isHeadTeacher && teacher.classTeacherAssignment?.stream
    ? { stream: teacher.classTeacherAssignment.stream }
    : {};
  const learners = term.academicYear.isCurrent
    ? await prisma.learnerProfile.findMany({
        where: { classLevel, status: "ACTIVE", ...streamFilter },
        select: { id: true, firstName: true, middleName: true, lastName: true, classLevel: true, stream: true },
      })
    : (await prisma.enrollment.findMany({
        where: { academicYearId: term.academicYearId, classLevel, ...streamFilter },
        include: { learner: { select: { id: true, firstName: true, middleName: true, lastName: true, classLevel: true, stream: true } } },
      })).map((item) => item.learner);
  if (!learners.length) redirect("/teacher/report-cards?shared=0");

  const guardianLinks = await prisma.learnerGuardian.findMany({
    where: { learnerId: { in: learners.map((learner) => learner.id) }, guardian: { userId: { not: null } } },
    select: { learnerId: true, guardian: { select: { userId: true } } },
  });
  const parentLearners = new Map<string, typeof learners>();
  for (const link of guardianLinks) {
    const parentId = link.guardian.userId;
    if (!parentId) continue;
    const learner = learners.find((item) => item.id === link.learnerId);
    if (!learner) continue;
    const current = parentLearners.get(parentId) || [];
    if (!current.some((item) => item.id === learner.id)) current.push(learner);
    parentLearners.set(parentId, current);
  }

  const results = await Promise.all([...parentLearners.entries()].map(async ([parentId, linkedLearners]) => {
    const links = linkedLearners.map((learner) => {
      const name = [learner.firstName, learner.middleName, learner.lastName].filter(Boolean).join(" ");
      const url = new URL(
        "/reports/" + learner.id + "?termId=" + academicTermId + "&assessment=" + encodeURIComponent(assessment),
        process.env.NEXT_PUBLIC_SITE_URL || "https://www.kyenjojodaycarenurseryandprimaryschool.online"
      ).toString();
      return name + " (" + learner.classLevel + (learner.stream ? " / " + learner.stream : "") + "): " + url;
    });
    const prefix = "The school has shared " + assessment + " report link(s) for your learner(s) in " + term.academicYear.name + " · " + term.name + ". Sign in to the Parent Portal to open each report:\n\n";
    const chunks: string[] = [];
    let current = prefix;
    for (const link of links) {
      if (current.length + link.length + 1 > 3900 && current !== prefix) {
        chunks.push(current);
        current = prefix;
      }
      current += (current === prefix ? "" : "\n") + link;
    }
    if (current !== prefix) chunks.push(current);
    const sent = await Promise.all(chunks.map((content) => createDirectConversationMessage(user.id, parentId, content).catch(() => null)));
    return sent.some(Boolean) ? parentId : null;
  }));
  const sharedParents = results.filter(Boolean).length;
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "CLASS_REPORT_LINKS_SHARED_WITH_PARENTS",
      details: JSON.stringify({ classLevel, academicTermId, assessment, learnerCount: learners.length, parentAccounts: sharedParents }),
    },
  });
  revalidatePath("/messages");
  revalidatePath("/teacher/report-cards");
  redirect("/teacher/report-cards?classLevel=" + encodeURIComponent(classLevel) + "&academicTermId=" + academicTermId + "&examName=" + encodeURIComponent(assessment) + "&shared=" + sharedParents);
}
