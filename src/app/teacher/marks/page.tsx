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
  searchParams: { examId?: string; subjectId?: string; classLevel?: string; stream?: string; classKey?: string; saved?: string; learnerId?: string; learnerQuery?: string };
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

  const learnerQuery = (searchParams.learnerQuery || "").trim();
  const learners = selectedClass && selectedAssignment && selectedExamId
    ? await prisma.learnerProfile.findMany({
        where: {
          classLevel: selectedClass.classLevel,
          status: "ACTIVE",
          ...(selectedClass.stream ? { stream: selectedClass.stream } : {}),
          ...(learnerQuery ? { OR: [
            { firstName: { contains: learnerQuery, mode: "insensitive" } },
            { lastName: { contains: learnerQuery, mode: "insensitive" } },
            { admissionNo: { contains: learnerQuery, mode: "insensitive" } },
          ] } : {}),
        },
        orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
        take: 50,
      })
    : [];
  const selectedLearner = learners.find((learner) => learner.id === searchParams.learnerId);

  const existingMarks = selectedExamId && selectedSubjectId && selectedLearner
    ? await prisma.mark.findMany({
        where: {
          examId: selectedExamId,
          subjectId: selectedSubjectId,
          learnerId: selectedLearner.id,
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
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div><h3 className="font-bold text-slate-900">Find one learner</h3><p className="text-xs text-slate-500">Search by learner name or admission number, then select the exact learner before entering a score.</p></div>
            <form method="GET" className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <input type="hidden" name="classKey" value={selectedClassKey} /><input type="hidden" name="subjectId" value={selectedSubjectId} /><input type="hidden" name="examId" value={selectedExamId} />
              <input name="learnerQuery" defaultValue={learnerQuery} placeholder="Learner name or admission number" className="min-h-11 min-w-0 rounded-xl border border-slate-300 px-3 text-sm" />
              <button className="min-h-11 rounded-xl bg-slate-800 px-4 text-sm font-bold text-white">Search learners</button>
            </form>
          {learners.length === 0 ? <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">No active learners match this search in the selected class and stream.</p> : (
            <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
              {learners.map((learner) => {
                const selected = learner.id === searchParams.learnerId;
                const href = `/teacher/marks?classKey=${encodeURIComponent(selectedClassKey)}&subjectId=${encodeURIComponent(selectedSubjectId)}&examId=${encodeURIComponent(selectedExamId)}&learnerQuery=${encodeURIComponent(learnerQuery)}&learnerId=${encodeURIComponent(learner.id)}`;
                return <a key={learner.id} href={href} aria-current={selected ? "true" : undefined} className={`flex min-h-12 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ${selected ? "border border-indigo-300 bg-indigo-50" : "hover:bg-slate-50"}`}>
                  <span className="min-w-0"><span className="block truncate font-semibold text-slate-900">{learner.firstName} {learner.lastName}</span><span className="text-xs text-slate-500">Admission no: {learner.admissionNo}</span></span><span className="shrink-0 text-xs font-bold text-indigo-700">{selected ? "Selected" : "Select"}</span>
                </a>;
              })}
            </div>
          )}
        </section>
        <form action={saveMarksAction} className="space-y-3">
          <input type="hidden" name="examId" value={selectedExamId} />
          <input type="hidden" name="subjectId" value={selectedSubjectId} />
          <input type="hidden" name="classLevel" value={selectedClass.classLevel} />
          <input type="hidden" name="stream" value={selectedClass.stream} />
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div>
              <h2 className="font-bold text-slate-900">{selectedClass.classLevel}{selectedClass.stream ? ` · ${selectedClass.stream}` : ""} / {selectedAssignment.subjectName}</h2>
              <p className="mt-1 text-xs text-slate-500">{selectedExam?.name} · {selectedExam?.term} {selectedExam?.year} · {learners.length} matching learners shown (maximum 50)</p>
            </div>
            <div className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">Scores out of 100</div>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div><h3 className="font-bold text-slate-900">Find one learner</h3><p className="text-xs text-slate-500">Search by learner name or admission number, then select the exact learner before entering a score.</p></div>

            {learners.length === 0 ? <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">No active learners match this search in the selected class and stream.</p> : (
              <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
                {learners.map((learner) => {
                  const selected = learner.id === searchParams.learnerId;
                  const href = `/teacher/marks?classKey=${encodeURIComponent(selectedClassKey)}&subjectId=${encodeURIComponent(selectedSubjectId)}&examId=${encodeURIComponent(selectedExamId)}&learnerQuery=${encodeURIComponent(learnerQuery)}&learnerId=${encodeURIComponent(learner.id)}`;
                  return <a key={learner.id} href={href} aria-current={selected ? "true" : undefined} className={`flex min-h-12 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ${selected ? "border border-indigo-300 bg-indigo-50" : "hover:bg-slate-50"}`}>
                    <span className="min-w-0"><span className="block truncate font-semibold text-slate-900">{learner.firstName} {learner.lastName}</span><span className="text-xs text-slate-500">Admission no: {learner.admissionNo}</span></span><span className="shrink-0 text-xs font-bold text-indigo-700">{selected ? "Selected" : "Select"}</span>
                  </a>;
                })}
              </div>
            )}
          </section>
          {selectedLearner ? (
            <div className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-sm">
              <div className="border-b border-indigo-100 bg-indigo-50 px-4 py-3"><p className="text-xs font-bold uppercase tracking-wide text-indigo-700">Selected learner — verify before saving</p><p className="mt-1 font-bold text-slate-900">{selectedLearner.firstName} {selectedLearner.lastName}</p><p className="text-xs text-slate-600">Admission no: {selectedLearner.admissionNo} · {selectedLearner.classLevel}{selectedLearner.stream ? ` · ${selectedLearner.stream}` : ""}</p></div>
              {(() => {
                const learner = selectedLearner;
                const mark = marksByLearner.get(learner.id);
                const learnerName = `${learner.firstName} ${learner.lastName}`;
                return <article className="px-3 py-4 sm:px-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_6rem] items-center gap-3">
                    <div className="min-w-0"><p className="text-sm font-semibold text-slate-900">{learnerName}</p><p className="text-xs text-slate-500">{learner.admissionNo}</p></div>
                    <div className="w-24 shrink-0"><label className="sr-only" htmlFor={`score-${learner.id}`}>Score for {learnerName}</label><input type="hidden" name="learnerIds" value={learner.id} /><input id={`score-${learner.id}`} type="number" name={`score_${learner.id}`} defaultValue={mark?.score ?? ""} min="0" max="100" step="1" inputMode="numeric" placeholder="0–100" className="min-h-11 w-full rounded-lg border border-slate-300 px-1 text-center text-base font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" /></div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-slate-500">{mark ? <><span className="font-semibold text-emerald-700">{mark.approvalStatus === "APPROVED" ? (mark.changeRequests.length ? "Change pending approval" : "Approved") : mark.approvalStatus === "PENDING" ? "Pending approval" : "Declined"}: {mark.score}/100</span> · Changes to approved marks require class-teacher approval.</> : "No score saved yet."}</p>{mark && <MarkDeleteButton markId={mark.id} learnerName={learnerName} />}</div>
                </article>;
              })()}
            </div>
          ) : <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center"><p className="font-semibold text-slate-800">Select one learner to enter or update a score</p><p className="mt-1 text-sm text-slate-500">The score form stays hidden until a learner is selected.</p></div>}
          {selectedLearner && <div className="sticky bottom-2 z-10 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none"><button type="submit" className="min-h-12 w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 sm:w-auto">{existingMarks.length ? "Save changes" : "Save grade"}</button><p className="mt-1 text-center text-[11px] text-slate-500 sm:text-left">Only the selected learner's score will be submitted.</p></div>}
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
