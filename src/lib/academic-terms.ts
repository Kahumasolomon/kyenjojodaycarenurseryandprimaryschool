import { prisma } from "@/lib/db";

export async function hasCompleteTermThreeMarks(academicYearId: string, classLevel: string, stream: string | null) {
  const year = await prisma.academicYear.findUnique({ where: { id: academicYearId }, select: { name: true } });
  const yearNumber = Number(year?.name);
  if (!year || !Number.isInteger(yearNumber)) return false;
  const [learners, subjects, exams] = await Promise.all([
    prisma.learnerProfile.findMany({
      where: { status: "ACTIVE", classLevel, ...(stream ? { stream } : {}) },
      select: { id: true },
    }),
    prisma.classSubject.findMany({ where: { classLevel }, select: { subjectId: true } }),
    prisma.exam.findMany({
      where: { name: "End of Term", term: "Term 3", year: yearNumber, classLevel, ...(stream ? { stream } : {}) },
      orderBy: { createdAt: "desc" },
      select: { id: true, subjectId: true },
    }),
  ]);
  if (!learners.length || !subjects.length) return false;
  const examBySubject = new Map<string, string>();
  for (const exam of exams) {
    if (exam.subjectId && !examBySubject.has(exam.subjectId)) examBySubject.set(exam.subjectId, exam.id);
  }
  const subjectExamIds = subjects.map((subject) => examBySubject.get(subject.subjectId));
  if (subjectExamIds.some((id) => !id)) return false;
  const examIds = subjectExamIds as string[];
  const marks = await prisma.mark.findMany({
    where: {
      examId: { in: examIds },
      learnerId: { in: learners.map((learner) => learner.id) },
      approvalStatus: "APPROVED",
      changeRequests: { none: { status: "PENDING" } },
    },
    select: { learnerId: true, examId: true },
  });
  const completed = new Set(marks.map((mark) => mark.learnerId + ":" + mark.examId));
  return learners.every((learner) => examIds.every((examId) => completed.has(learner.id + ":" + examId)));
}

export async function isClassTermProgressionEligible(academicYearId: string, classLevel: string, stream: string | null) {
  const term = await prisma.academicTerm.findUnique({
    where: { academicYearId_termNumber: { academicYearId, termNumber: 3 } },
    select: { id: true, status: true },
  });
  if (!term || term.status !== "COMPLETED") return false;
  const submission = await prisma.classTermResultSubmission.findUnique({
    where: { academicTermId_classLevel_stream: { academicTermId: term.id, classLevel, stream: stream || "" } },
    select: { id: true },
  });
  if (!submission) return false;
  return hasCompleteTermThreeMarks(academicYearId, classLevel, stream);
}

export async function getCurrentClassTermThreeState(classLevel: string, stream: string | null) {
  const year = await prisma.academicYear.findFirst({ where: { isCurrent: true }, select: { id: true, name: true } });
  if (!year) return { year: null, term: null, submitted: false, eligible: false };
  const term = await prisma.academicTerm.findUnique({
    where: { academicYearId_termNumber: { academicYearId: year.id, termNumber: 3 } },
    select: { id: true, status: true },
  });
  if (!term) return { year, term: null, submitted: false, eligible: false };
  const submission = await prisma.classTermResultSubmission.findUnique({
    where: { academicTermId_classLevel_stream: { academicTermId: term.id, classLevel, stream: stream || "" } },
    select: { id: true },
  });
  const complete = await hasCompleteTermThreeMarks(year.id, classLevel, stream);
  return { year, term, submitted: !!submission, eligible: term.status === "COMPLETED" && !!submission && complete };
}
