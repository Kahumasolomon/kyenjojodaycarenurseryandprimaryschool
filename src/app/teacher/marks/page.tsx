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
  if (!teacher || !teacher.assignedClass) {
    return <div className="p-10 text-center text-red-600 font-bold">No class assigned. Contact Admin.</div>;
  }

  // Fetch exams
  const exams = await prisma.exam.findMany();

  // FETCH ONLY SUBJECTS ALLOCATED TO THE TEACHER'S CLASS
  const classAllocations = await prisma.classSubject.findMany({
    where: { classLevel: teacher.assignedClass },
    include: { subject: true }
  });
  const subjects = classAllocations.map(a => a.subject);

  // Fetch active learners in the teacher's class
  const learners = await prisma.learnerProfile.findMany({
    where: { classLevel: teacher.assignedClass, status: "ACTIVE" },
    orderBy: { firstName: "asc" }
  });

  const selectedExamId = searchParams.examId;
  const selectedSubjectId = searchParams.subjectId;

  // Fetch existing marks if an exam and subject are selected
  let existingMarks: any[] = [];
  if (selectedExamId && selectedSubjectId) {
    existingMarks = await prisma.mark.findMany({
      where: { examId: selectedExamId, subjectId: selectedSubjectId, teacherId: teacher.id }
    });
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-primary mb-4">Enter Grades: {teacher.assignedClass}</h1>
      
      {/* Form to select Exam and Subject */}
      <form className="flex flex-col sm:flex-row gap-4 mb-6 bg-white p-4 rounded border border-gray-200 shadow-sm">
        <select name="examId" defaultValue={selectedExamId} className="border p-2 rounded flex-1 text-sm outline-none focus:border-primary" required>
          <option value="">Select Exam...</option>
          {exams.map(e => <option key={e.id} value={e.id}>{e.name} - {e.term} {e.year}</option>)}
        </select>
        
        <select name="subjectId" defaultValue={selectedSubjectId} className="border p-2 rounded flex-1 text-sm outline-none focus:border-primary" required>
          <option value="">Select Subject...</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        
        <button type="submit" className="bg-primary text-white px-6 py-2 rounded font-semibold text-sm hover:bg-primary-dark transition">
          Load
        </button>
      </form>

      {/* Grading Form */}
      {selectedExamId && selectedSubjectId && (
        <form action={saveMarksAction} className="bg-white p-4 rounded border border-gray-200 shadow-sm">
          <input type="hidden" name="examId" value={selectedExamId} />
          <input type="hidden" name="subjectId" value={selectedSubjectId} />
          
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-3 py-2 font-semibold text-gray-600">Adm No</th>
                <th className="px-3 py-2 font-semibold text-gray-600">Learner Name</th>
                <th className="px-3 py-2 w-32 font-semibold text-gray-600">Score (0-100)</th>
              </tr>
            </thead>
            <tbody>
              {learners.map(l => {
                const existing = existingMarks.find(m => m.learnerId === l.id);
                return (
                  <tr key={l.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-3 py-2 text-gray-600">{l.admissionNo}</td>
                    <td className="px-3 py-2 font-medium text-gray-800">{l.firstName} {l.lastName}</td>
                    <td className="px-3 py-2">
                      <input type="hidden" name="learnerIds" value={l.id} />
                      <input 
                        type="number" 
                        name={`score_${l.id}`} 
                        defaultValue={existing?.score || ""} 
                        min="0" max="100" 
                        className="w-full border rounded px-2 py-1 text-sm outline-none focus:border-primary" 
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button type="submit" className="mt-4 bg-primary text-white px-6 py-2 rounded font-semibold text-sm hover:bg-primary-dark transition shadow-sm">
            Save Grades
          </button>
        </form>
      )}
    </div>
  );
}