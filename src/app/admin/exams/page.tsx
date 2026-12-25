import { prisma } from "@/lib/db";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import ExamsSubjectsManager from "@/components/admin/ExamsSubjectsManager";

export const dynamic = "force-dynamic";

export default async function ExamsAdminPage() {
  await requireAdmin();
  const [subjects, exams, classSubjects, terms] = await Promise.all([
    prisma.subject.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, code: true } }),
    prisma.exam.findMany({ where: { classLevel: { not: null }, subjectId: { not: null }, academicTermId: { not: null } }, orderBy: [{ year: "desc" }, { createdAt: "desc" }], select: { id: true, name: true, term: true, year: true, academicTermId: true, classLevel: true, subjectId: true, stream: true, createdAt: true } }),
    prisma.classSubject.findMany({ include: { subject: { select: { name: true } } }, orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }] }),
    prisma.academicTerm.findMany({ include: { academicYear: { select: { name: true } } }, orderBy: [{ academicYear: { name: "desc" } }, { termNumber: "asc" }] }),
  ]);

  return <main className="px-3 py-4 sm:px-6 sm:py-6"><div className="mx-auto mb-4 flex w-full max-w-6xl justify-stretch sm:justify-end"><Link href="/admin/exams/marks" className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white sm:w-auto">Manage learner marks</Link></div><ExamsSubjectsManager subjects={subjects} exams={exams} classSubjects={classSubjects} terms={terms} /></main>;
}
