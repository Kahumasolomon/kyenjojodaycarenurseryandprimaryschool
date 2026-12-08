import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { SubjectForm, ExamForm } from "@/components/admin/ExamForms";
import { createSubjectAction, createExamAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ExamsAdminPage() {
  await requireAdmin();
  
  // Fetch master subjects and exams
  const subjects = await prisma.subject.findMany({ orderBy: { name: "asc" } });
  const exams = await prisma.exam.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="font-serif text-2xl font-bold text-primary mb-6">Exams & Subjects Setup</h1>
      
      <div className="grid gap-6 md:grid-cols-2">
        {/* Left Column: Subjects */}
        <div>
          <SubjectForm action={createSubjectAction} />
          <div className="mt-4 bg-white rounded border border-gray-200 p-4">
            <h3 className="font-semibold text-sm mb-2 text-gray-800">Master Subjects List</h3>
            <ul className="text-sm list-disc pl-5 space-y-1 text-gray-600">
              {subjects.map(s => (
                <li key={s.id}>{s.name} {s.code && <span className="text-xs text-gray-400">({s.code})</span>}</li>
              ))}
              {subjects.length === 0 && <p className="text-gray-400 italic list-none">No subjects created yet.</p>}
            </ul>
          </div>
        </div>

        {/* Right Column: Exams */}
        <div>
          <ExamForm action={createExamAction} />
          <div className="mt-4 bg-white rounded border border-gray-200 p-4">
            <h3 className="font-semibold text-sm mb-2 text-gray-800">Existing Exams</h3>
            <ul className="text-sm list-disc pl-5 space-y-1 text-gray-600">
              {exams.map(e => (
                <li key={e.id}>{e.name} - {e.term} {e.year}</li>
              ))}
              {exams.length === 0 && <p className="text-gray-400 italic list-none">No exams created yet.</p>}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}