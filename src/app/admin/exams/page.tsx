import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import ExamsSubjectsManager from "@/components/admin/ExamsSubjectsManager";

export const dynamic = "force-dynamic";

export default async function ExamsAdminPage() {
  await requireAdmin();
  const [subjects, exams, classSubjects] = await Promise.all([
    prisma.subject.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, code: true } }),
    prisma.exam.findMany({ orderBy: [{ year: "desc" }, { createdAt: "desc" }], select: { id: true, name: true, term: true, year: true, classLevel: true, subjectId: true, stream: true, createdAt: true } }),
    prisma.classSubject.findMany({ include: { subject: { select: { name: true } } }, orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }] }),
  ]);

  return <main className="px-3 py-4 sm:px-6 sm:py-6"><ExamsSubjectsManager subjects={subjects} exams={exams} classSubjects={classSubjects} /></main>;
}
