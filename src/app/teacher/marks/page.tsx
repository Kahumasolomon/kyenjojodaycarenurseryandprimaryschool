import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { saveMarksAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TeacherMarksPage({
  searchParams,
}: {
  searchParams: { examId?: string; subjectId?: string };
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id } });
  if (!teacher || !teacher.assignedClass) return <div className="p-10 text-red-600">No class assigned.</div>;

  const exams = await prisma.exam.findMany();
  const subjects = await prisma.subject.findMany();

  // FILTER: ONLY ACTIVE LEARNERS
  const learners = await prisma.learnerProfile.findMany({
    where: { 
      classLevel: teacher.assignedClass,
      status: "ACTIVE", // <--- ADDED THIS
      ...(teacher.assignedStream ? { stream: teacher.assignedStream } : {})
    },
    orderBy: { firstName: "asc" }
  });

  const selectedExamId = searchParams.examId;
  const selectedSubjectId = searchParams.subjectId;

  let existingMarks: any[] = [];
  if (selectedExamId && selectedSubjectId) {
    existingMarks = await prisma.mark.findMany({
      where: { examId: selectedExamId, subjectId: selectedSubjectId, teacherId: teacher.id }
    });
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-primary mb-4">Enter Grades</h1>
      
      <form className="flex gap-4 mb-6 bg-white p-4 rounded border">
        <select name="examId" defaultValue={selectedExamId} className="border p-2 rounded flex-1" required>
          <option value="">Select Exam...</option>
          {exams.map(e => <option key={e.id} value={e.id}>{e.name} - {e.term} {e.year}</option>)}
        </select>
        <select name="subjectId" defaultValue={selectedSubjectId} className="border p-2 rounded flex-1" required>
          <option value="">Select Subject...</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button type="submit" className="bg-primary text-white px-4 py-2 rounded font-semibold">Load</button>
      </form>

      {selectedExamId && selectedSubjectId && (
        <form action={saveMarksAction} className="bg-white p-4 rounded border">
          <input type="hidden" name="examId" value={selectedExamId} />
          <input type="hidden" name="subjectId" value={selectedSubjectId} />
          
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-3 py-2">Adm No</th>
                <th className="px-3 py-2">Learner Name</th>
                <th className="px-3 py-2 w-32">Score (0-100)</th>
              </tr>
            </thead>
            <tbody>
              {learners.map(l => {
                const existing = existingMarks.find(m => m.learnerId === l.id);
                return (
                  <tr key={l.id} className="border-b">
                    <td className="px-3 py-2">{l.admissionNo}</td>
                    <td className="px-3 py-2 font-medium">{l.firstName} {l.lastName}</td>
                    <td className="px-3 py-2">
                      <input type="hidden" name="learnerIds" value={l.id} />
                      <input 
                        type="number" 
                        name={`score_${l.id}`} 
                        defaultValue={existing?.score || ""} 
                        min="0" max="100" 
                        className="w-full border rounded px-2 py-1" 
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button type="submit" className="mt-4 bg-primary text-white px-4 py-2 rounded font-semibold">Save Grades</button>
        </form>
      )}
    </div>
  );
}