import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { saveMarksAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TeacherMarksPage({
  searchParams,
}: {
  searchParams: { examId?: string; subjectId?: string; classLevel?: string };
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { subjectAssignments: { include: { subject: true } } },
  });
  if (!teacher) redirect("/login");

  const assignmentOptions = teacher.isHeadTeacher
    ? (await prisma.classSubject.findMany({ include: { subject: true }, orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }] }))
        .map((item) => ({ subjectId: item.subjectId, subjectName: item.subject.name, classLevel: item.classLevel, stream: "" }))
    : teacher.subjectAssignments.map((item) => ({ subjectId: item.subjectId, subjectName: item.subject.name, classLevel: item.classLevel, stream: item.stream }));

  const classLevels = Array.from(new Set(assignmentOptions.map((item) => item.classLevel)));
  const selectedClassLevel = searchParams.classLevel && classLevels.includes(searchParams.classLevel)
    ? searchParams.classLevel
    : classLevels[0] || "";
  const subjects = assignmentOptions.filter((item) => item.classLevel === selectedClassLevel);
  const selectedSubjectId = subjects.some((item) => item.subjectId === searchParams.subjectId)
    ? searchParams.subjectId!
    : subjects[0]?.subjectId || "";
  const selectedExamId = searchParams.examId;

  if (assignmentOptions.length === 0) {
    return <div className="mx-auto max-w-4xl p-6"><h1 className="text-2xl font-bold text-primary">Enter Grades</h1><p className="mt-3 text-sm text-gray-600">No subject/class assignments are available. Ask the Admin to assign the subjects you teach.</p></div>;
  }

  const exams = await prisma.exam.findMany({ orderBy: { createdAt: "desc" } });
  const selectedAssignment = subjects.find((item) => item.subjectId === selectedSubjectId);
  const learners = selectedClassLevel
    ? await prisma.learnerProfile.findMany({
        where: { classLevel: selectedClassLevel, status: "ACTIVE", ...(subjects.find((item) => item.subjectId === selectedSubjectId)?.stream ? { stream: subjects.find((item) => item.subjectId === selectedSubjectId)!.stream } : {}) },
        orderBy: { firstName: "asc" },
      })
    : [];

  let existingMarks: any[] = [];
  if (selectedExamId && selectedSubjectId) {
    existingMarks = await prisma.mark.findMany({
      where: { examId: selectedExamId, subjectId: selectedSubjectId, teacherId: teacher.id },
    });
  }

  return (
    <div className="mx-auto max-w-4xl p-6">
      <h1 className="mb-4 text-2xl font-bold text-primary">Enter Grades</h1>
      <form className="mb-6 flex flex-wrap gap-4 rounded border bg-white p-4">
        <select name="classLevel" defaultValue={selectedClassLevel} className="min-w-[130px] flex-1 rounded border p-2" required>
          {classLevels.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select name="subjectId" defaultValue={selectedSubjectId} className="min-w-[150px] flex-1 rounded border p-2" required>
          {subjects.map((item) => <option key={item.subjectId} value={item.subjectId}>{item.subjectName}</option>)}
        </select>
        <select name="examId" defaultValue={selectedExamId} className="min-w-[150px] flex-1 rounded border p-2" required>
          <option value="">Select Exam...</option>
          {exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.name} - {exam.term} {exam.year}</option>)}
        </select>
        <button type="submit" className="rounded bg-primary px-4 py-2 font-semibold text-white">Load</button>
      </form>

      {selectedExamId && selectedSubjectId && selectedAssignment && (
        <form action={saveMarksAction} className="rounded border bg-white p-4">
          <input type="hidden" name="examId" value={selectedExamId} />
          <input type="hidden" name="subjectId" value={selectedSubjectId} />
          <input type="hidden" name="classLevel" value={selectedClassLevel} />
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50"><tr><th className="px-3 py-2">Adm No</th><th className="px-3 py-2">Learner Name</th><th className="w-32 px-3 py-2">Score (0-100)</th></tr></thead>
            <tbody>
              {learners.map((learner) => {
                const existing = existingMarks.find((mark) => mark.learnerId === learner.id);
                return (
                  <tr key={learner.id} className="border-b">
                    <td className="px-3 py-2">{learner.admissionNo}</td>
                    <td className="px-3 py-2 font-medium">{learner.firstName} {learner.lastName}</td>
                    <td className="px-3 py-2">
                      <input type="hidden" name="learnerIds" value={learner.id} />
                      <input type="number" name={`score_${learner.id}`} defaultValue={existing?.score ?? ""} min="0" max="100" className="w-full rounded border px-2 py-1" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button type="submit" className="mt-4 rounded bg-primary px-4 py-2 font-semibold text-white">Save Grades</button>
        </form>
      )}
    </div>
  );
}
