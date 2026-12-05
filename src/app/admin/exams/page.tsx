import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { SubjectForm, ExamForm } from "@/components/admin/ExamForms";
import { createSubjectAction, createExamAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ExamsAdminPage() {
  await requireAdmin();
  const subjects = await prisma.subject.findMany();
  const exams = await prisma.exam.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-primary mb-6">Exams & Subjects Setup</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <SubjectForm action={createSubjectAction} />
          <div className="mt-4 bg-white rounded border border-gray-200 p-4">
            <h3 className="font-semibold text-sm mb-2">Existing Subjects</h3>
            <ul className="text-sm list-disc pl-5">
              {subjects.map(s => <li key={s.id}>{s.name} {s.code && `(${s.code})`}</li>)}
            </ul>
          </div>
        </div>
        <div>
          <ExamForm action={createExamAction} />
          <div className="mt-4 bg-white rounded border border-gray-200 p-4">
            <h3 className="font-semibold text-sm mb-2">Existing Exams</h3>
            <ul className="text-sm list-disc pl-5">
              {exams.map(e => <li key={e.id}>{e.name} - {e.term} {e.year}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}