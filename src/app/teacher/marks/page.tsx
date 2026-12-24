import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { saveMarksAction } from "./actions";
import MarkDeleteButton from "@/components/teacher/MarkDeleteButton";

export const dynamic = "force-dynamic";

type AssignmentOption = {
  classLevel: string;
  stream: string;
  subjectId: string;
  subjectName: string;
};

export default async function TeacherMarksPage({
  searchParams,
}: {
  searchParams: { examId?: string; subjectId?: string; classLevel?: string; stream?: string; classKey?: string; saved?: string };
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: {
      subjectAssignments: { include: { subject: { select: { name: true } } } },
      classTeacherAssignment: true,
    },
  });
  if (!teacher) redirect("/login");

  const assignmentOptions: AssignmentOption[] = [];
  if (teacher.isHeadTeacher) {
    const allocations = await prisma.classSubject.findMany({
      include: { subject: { select: { name: true } } },
      orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }],
    });
    assignmentOptions.push(...allocations.map((item) => ({
      classLevel: item.classLevel, stream: "", subjectId: item.subjectId, subjectName: item.subject.name,
    })));
  } else {
    for (const item of teacher.subjectAssignments) {
      assignmentOptions.push({
        classLevel: item.classLevel,
        stream: item.stream || "",
        subjectId: item.subjectId,
        subjectName: item.subject.name,
      });
    }
    if (teacher.classTeacherAssignment) {
      const classAssignment = teacher.classTeacherAssignment;
      const classSubjects = await prisma.classSubject.findMany({
        where: { classLevel: classAssignment.classLevel },
        include: { subject: { select: { name: true } } },
        orderBy: { subject: { name: "asc" } },
      });
      for (const item of classSubjects) {
        assignmentOptions.push({
          classLevel: classAssignment.classLevel,
          stream: classAssignment.stream || "",
          subjectId: item.subjectId,
          subjectName: item.subject.name,
        });
      }
    }
  }

  const uniqueAssignments = Array.from(
    new Map(assignmentOptions.map((item) => [
      `${item.classLevel}|${item.stream}|${item.subjectId}`, item,
    ])).values()
  );
  const classOptions = Array.from(new Map(uniqueAssignments.map((item) => [
    `${item.classLevel}|${item.stream}`, { classLevel: item.classLevel, stream: item.stream },
  ])).values());

  const requestedClassKey = searchParams.classKey ||
    (searchParams.classLevel ? `${searchParams.classLevel}|${searchParams.stream || ""}` : "");
  const selectedClass = classOptions.find((item) =>
    `${item.classLevel}|${item.stream}` === requestedClassKey
  ) || classOptions[0];
  const selectedClassKey = selectedClass ? `${selectedClass.classLevel}|${selectedClass.stream}` : "";
  const subjects = selectedClass
    ? uniqueAssignments.filter((item) => item.classLevel === selectedClass.classLevel && item.stream === selectedClass.stream)
    : [];
  const selectedSubjectId = subjects.some((item) => item.subjectId === searchParams.subjectId)
    ? searchParams.subjectId!
    : subjects[0]?.subjectId || "";
  const selectedAssignment = subjects.find((item) => item.subjectId === selectedSubjectId);
  const exams = selectedClass && selectedSubjectId
    ? await prisma.exam.findMany({
        where: {
          classLevel: selectedClass.classLevel,
          subjectId: selectedSubjectId,
          academicTermId: { not: null },
          name: { in: ["Beginning of Term", "Mid-Term", "End of Term"] },
          stream: { in: selectedClass.stream ? ["", selectedClass.stream] : [""] },
        },
        orderBy: [{ year: "desc" }, { createdAt: "desc" }],
      })
    : [];
  const selectedExamId = exams.some((exam) => exam.id === searchParams.examId) ? searchParams.examId! : "";

  if (uniqueAssignments.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Teacher workspace</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Learner grades</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">No class and subject assignments are linked to your account yet. Ask the Admin to assign your class or subjects before entering results.</p>
        </section>
      </main>
    );
  }

  const learners = selectedClass && selectedAssignment
    ? await prisma.learnerProfile.findMany({
        where: {
          classLevel: selectedClass.classLevel,
          status: "ACTIVE",
          ...(selectedClass.stream ? { stream: selectedClass.stream } : {}),
        },
        orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      })
    : [];

  const existingMarks = selectedExamId && selectedSubjectId
    ? await prisma.mark.findMany({
        where: {
          examId: selectedExamId,
          subjectId: selectedSubjectId,
          learnerId: { in: learners.map((learner) => learner.id) },
        },
        include: {
          learner: { select: { firstName: true, lastName: true, admissionNo: true } },
          changeRequests: { where: { status: "PENDING" }, select: { id: true, proposedScore: true } },
        },
      })
    : [];
  const marksByLearner = new Map(existingMarks.map((mark) => [mark.learnerId, mark]));
  const selectedExam = exams.find((exam) => exam.id === selectedExamId);

  return (
    <main className="mx-auto w-full max-w-5xl space-y-4 px-3 py-5 sm:px-5 sm:py-8">
      <header className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Teacher workspace</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Learner grades</h1>
        <p className="text-sm text-slate-500">Choose your class, assigned subject and class-specific exam. Subject teachers submit marks for class-teacher approval.</p>
      </header>

      <form method="GET" className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-xs font-semibold text-slate-700">Class
          <select name="classKey" defaultValue={selectedClassKey} className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" required>
            {classOptions.map((item) => {
              const key = `${item.classLevel}|${item.stream}`;
              return <option key={key} value={key}>{item.classLevel}{item.stream ? ` · ${item.stream}` : ""}</option>;
            })}
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-700">Subject
          <select name="subjectId" defaultValue={selectedSubjectId} className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" required>
            {subjects.map((item) => <option key={item.subjectId} value={item.subjectId}>{item.subjectName}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-700">Assessment period
          <select name="examId" defaultValue={selectedExamId} className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" required>
            <option value="">Select exam</option>
            {exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.name} · {exam.term} {exam.year}</option>)}
          </select>
        </label>
        <div className="flex items-end">
          <button type="submit" className="min-h-12 w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-indigo-700">Load learners</button>
        </div>
        <p className="text-xs leading-5 text-slate-500 sm:col-span-2 lg:col-span-4">Only classes and subjects linked to your teacher account are available here. Class teachers see all subjects allocated to their assigned class.</p>
      </form>

      {searchParams.saved === "1" && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">Grades saved successfully. The updated scores are shown below.</div>
      )}

      {selectedClass && selectedAssignment && selectedExamId ? (
        <form action={saveMarksAction} className="space-y-3">
          <input type="hidden" name="examId" value={selectedExamId} />
          <input type="hidden" name="subjectId" value={selectedSubjectId} />
          <input type="hidden" name="classLevel" value={selectedClass.classLevel} />
          <input type="hidden" name="stream" value={selectedClass.stream} />
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div>
              <h2 className="font-bold text-slate-900">{selectedClass.classLevel}{selectedClass.stream ? ` · ${selectedClass.stream}` : ""} / {selectedAssignment.subjectName}</h2>
              <p className="mt-1 text-xs text-slate-500">{selectedExam?.name} · {selectedExam?.term} {selectedExam?.year} · {learners.length} active learners</p>
            </div>
            <div className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">Scores out of 100</div>
          </section>

          {learners.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-7 text-center text-sm text-slate-500">No active learners are currently linked to this class and stream.</div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {learners.map((learner, index) => {
                const mark = marksByLearner.get(learner.id);
                const learnerName = `${learner.firstName} ${learner.lastName}`;
                return (
                  <article key={learner.id} className="border-b border-slate-100 px-3 py-3 last:border-b-0 sm:px-4">
                    <div className="grid grid-cols-[2rem_minmax(0,1fr)_5.5rem] items-center gap-2 sm:grid-cols-[2rem_minmax(0,1fr)_6rem] sm:gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-xs font-semibold text-slate-500">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">{learnerName}</p>
                        <p className="text-xs text-slate-500">{learner.admissionNo}</p>
                      </div>
                      <div className="w-24 shrink-0">
                        <label className="sr-only" htmlFor={`score-${learner.id}`}>Score for {learnerName}</label>
                        <input type="hidden" name="learnerIds" value={learner.id} />
                        <input id={`score-${learner.id}`} type="number" name={`score_${learner.id}`} defaultValue={mark?.score ?? ""} min="0" max="100" step="1" inputMode="numeric" placeholder="0–100" className="min-h-11 w-full rounded-lg border border-slate-300 px-1 text-center text-base font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
                      </div>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 pl-10">
                      <p className="text-xs text-slate-500">{mark ? <><span className="font-semibold text-emerald-700">{mark.approvalStatus === "APPROVED" ? (mark.changeRequests.length ? "Change pending approval" : "Approved") : mark.approvalStatus === "PENDING" ? "Pending approval" : "Declined"}: {mark.score}/100</span> · Changes to approved marks require class-teacher approval.</> : "No score saved yet."}</p>
                      {mark && <MarkDeleteButton markId={mark.id} learnerName={learnerName} />}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {learners.length > 0 && (
            <div className="sticky bottom-2 z-10 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
              <button type="submit" className="min-h-12 w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 sm:w-auto">{existingMarks.length ? "Save changes" : "Save grades"}</button>
              <p className="mt-1 text-center text-[11px] text-slate-500 sm:text-left">Saving updates existing scores for this exam and subject.</p>
            </div>
          )}
        </form>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center">
          <p className="font-semibold text-slate-800">Choose an exam to review learner grades</p>
          <p className="mt-1 text-sm text-slate-500">Select the class, subject and exam above, then load the learners.</p>
        </div>
      )}
    </main>
  );
}
