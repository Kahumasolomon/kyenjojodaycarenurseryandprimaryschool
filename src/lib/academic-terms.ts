import { prisma } from "@/lib/db";

export async function hasCompleteTermThreeMarks(academicYearId: string, classLevel: string, stream: string | null) {
  const term = await prisma.academicTerm.findUnique({ where: { academicYearId_termNumber: { academicYearId, termNumber: 3 } }, select: { id: true } });
  if (!term) return false;
  const [learners, subjects, exams] = await Promise.all([
    prisma.learnerProfile.findMany({
      where: { status: "ACTIVE", classLevel, ...(stream ? { stream } : {}) },
      select: { id: true },
    }),
    prisma.classSubject.findMany({ where: { classLevel }, select: { subjectId: true } }),
    prisma.exam.findMany({
      where: { name: "End of Term", academicTermId: term.id, classLevel, stream: stream || "" },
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

/**
 * Returns the term covering today's date for the selected/current academic year.
 * Configured calendar dates take precedence over manually stored ACTIVE status.
 * COMPLETED remains a final state and is never reopened by the calendar clock.
 */
export async function getCurrentAcademicTerm(academicYearId?: string) {
  const year = academicYearId
    ? await prisma.academicYear.findUnique({ where: { id: academicYearId }, include: { terms: { orderBy: { termNumber: "asc" } } } })
    : await prisma.academicYear.findFirst({ where: { isCurrent: true }, include: { terms: { orderBy: { termNumber: "asc" } } } });
  if (!year) return null;
  const kampalaDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kampala", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const calendarDate = new Date(`${kampalaDate}T12:00:00.000Z`);
  const dated = year.terms.find((term) => term.startDate && term.endDate && term.startDate <= calendarDate && term.endDate >= calendarDate);
  if (dated) return { ...dated, effectiveStatus: dated.status === "COMPLETED" ? "COMPLETED" as const : "ACTIVE" as const };
  if (year.terms.some((term) => term.startDate && term.endDate)) return null;
  const explicitlyActive = year.terms.find((term) => term.status === "ACTIVE");
  return explicitlyActive ? { ...explicitlyActive, effectiveStatus: explicitlyActive.status } : null;
}
