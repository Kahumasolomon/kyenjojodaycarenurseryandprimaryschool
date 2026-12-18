import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import ExamsSubjectsManager from "@/components/admin/ExamsSubjectsManager";

export const dynamic = "force-dynamic";

export default async function ExamsAdminPage() {
  await requireAdmin();
  const [subjects, exams] = await Promise.all([
    prisma.subject.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, code: true } }),
    prisma.exam.findMany({ orderBy: [{ year: "desc" }, { createdAt: "desc" }], select: { id: true, name: true, term: true, year: true, createdAt: true } }),
  ]);

  return <main className="px-3 py-4 sm:px-6 sm:py-6"><ExamsSubjectsManager subjects={subjects} exams={exams} /></main>;
}
