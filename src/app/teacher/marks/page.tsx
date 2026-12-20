import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { saveMarksAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TeacherMarksPage({
  searchParams,
}: {
  searchParams: { examId?: string; subjectId?: string; classLevel?: string; stream?: string };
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
  const selectedStream = searchParams.stream || "";\n  const selectedExamId = searchParams.examId;

  if (assignmentOptions.length === 0) {
    return <div className="mx-auto max-w-4xl p-6"><h1 className="text-2xl font-bold text-primary">Enter Grades</h1><p className="mt-3 text-sm text-gray-600">No subject/class assignments are available. Ask the Admin to assign the subjects you teach.</p></div>;
  }

  const exams = await prisma.exam.findMany({ orderBy: { createdAt: "desc" } });
  const matchingSubjectOptions = subjects.filter((item) => item.subjectId === selectedSubjectId);\n  const selectedAssignment = matchingSubjectOptions.find((item) => (item.stream || "") === selectedStream) || matchingSubjectOptions[0];
  const learners = selectedClassLevel
    ? await prisma.learnerProfile.findMany({
        where: { classLevel: selectedClassLevel, status: "ACTIVE", ...(selectedAssignment?.stream ? { stream: selectedAssignment.stream } : {}) },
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
    <main className="mx-auto max-w-5xl space-y-5 px-3 py-5 sm:px-5 sm:py-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Teacher workspace</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Enter learner grades</h1>
        <p className="mt-1 text-sm text-slate-500">Choose your assigned class, subject and exam, then enter scores on each learner card.</p>
      </header>
      <form className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <input type="hidden" name="stream" value={selectedAssignment?.stream || ""} />
        <label className="block text-xs font-semibold text-slate-600">Class
          <select name="classLevel" defaultValue={selectedClassLevel} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm" required>
            {classLevels.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-600">Subject
          <select name="subjectId" defaultValue={selectedSubjectId} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm" required>
            {Array.from(new Map(subjects.map((item) => [item.subjectId, item])).values()).map((item) => <option key={item.subjectId} value={item.subjectId}>{item.subjectName}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-600">Exam
          <select name="examId" defaultValue={selectedExamId} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm" required>
            <option value="">Select exam</option>
            {exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.name} · {exam.term} {exam.year}</option>)}
          </select>
        </label>
        <div className="flex items-end">
          <button type="submit" className="min-h-11 w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700">Load class list</button>
        </div>
      </form>
      {selectedExamId && selectedSubjectId && selectedAssignment && (
        <form action={saveMarksAction} className="space-y-3">
          <input type="hidden" name="examId" value={selectedExamId} />
          <input type="hidden" name="subjectId" value={selectedSubjectId} />
          <input type="hidden" name="classLevel" value={selectedClassLevel} />
          <input type="hidden" name="stream" value={selectedAssignment.stream || ""} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-slate-900">{selectedAssignment.classLevel} · {selectedAssignment.subjectName}</h2>
              <p className="text-xs text-slate-500">{selectedAssignment.stream ? `Stream: ${selectedAssignment.stream} · ` : ""}{learners.length} learners · {exams.find((exam) => exam.id === selectedExamId)?.name}</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">Scores out of 100</span>
          </div>
          {learners.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-7 text-center text-sm text-slate-500">No active learners found in this class and stream.</div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {learners.map((learner, index) => {
                const existing = existingMarks.find((mark) => mark.learnerId === learner.id);
                return (
                  <article key={learner.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{learner.firstName} {learner.lastName}</p>
                      <p className="text-xs text-slate-500">{learner.admissionNo}</p>
                    </div>
                    <div className="w-24 shrink-0">
                      <label className="sr-only" htmlFor={`score-${learner.id}`}>Score for {learner.firstName} {learner.lastName}</label>
                      <input type="hidden" name="learnerIds" value={learner.id} />
                      <input id={`score-${learner.id}`} type="number" name={`score_${learner.id}`} defaultValue={existing?.score ?? ""} min="0" max="100" inputMode="numeric" placeholder="0–100" className="min-h-11 w-full rounded-xl border border-slate-300 px-2 text-center text-sm font-semibold" />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {learners.length > 0 && <button type="submit" className="min-h-12 w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 sm:w-auto">Save grades</button>}
        </form>
      )}
    </main>
  );
}
