import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getCurrentClassTermThreeState } from "@/lib/academic-terms";
import { submitClassTermResultsAction } from "./actions";

export const dynamic = "force-dynamic";

type AssignmentCard = {
  key: string;
  classLevel: string;
  stream: string;
  subjectId?: string;
  subjectName?: string;
  learnerCount: number;
  kind: "class" | "subject";
};

export default async function TeacherLearnersPage({
  searchParams,
}: {
  searchParams: { classLevel?: string; subjectId?: string; stream?: string; scope?: string; group?: string; search?: string; error?: string; saved?: string };
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: {
      classTeacherAssignment: true,
      subjectAssignments: { include: { subject: { select: { name: true } } } },
    },
  });
  if (!teacher) redirect("/login");

  const subjectAssignments = teacher.isHeadTeacher
    ? (await prisma.classSubject.findMany({
        include: { subject: { select: { name: true } } },
        orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }],
      })).map((item) => ({ ...item, stream: "" }))
    : teacher.subjectAssignments;

  const cardDefinitions: Omit<AssignmentCard, "learnerCount">[] = [];
  if (teacher.classTeacherAssignment) {
    const item = teacher.classTeacherAssignment;
    cardDefinitions.push({
      key: `class|${item.classLevel}|${item.stream || ""}`,
      classLevel: item.classLevel,
      stream: item.stream || "",
      kind: "class",
    });
  }
  for (const item of subjectAssignments) {
    const key = `subject|${item.classLevel}|${item.subjectId}|${item.stream || ""}`;
    if (!cardDefinitions.some((card) => card.key === key)) {
      cardDefinitions.push({
        key,
        classLevel: item.classLevel,
        stream: item.stream || "",
        subjectId: item.subjectId,
        subjectName: item.subject.name,
        kind: "subject",
      });
    }
  }

  const cards: AssignmentCard[] = await Promise.all(cardDefinitions.map(async (card) => ({
    ...card,
    learnerCount: await prisma.learnerProfile.count({
      where: {
        status: "ACTIVE",
        classLevel: card.classLevel,
        ...(card.stream ? { stream: card.stream } : {}),
      },
    }),
  })));

  // A class teacher can teach the full class curriculum; a subject teacher
  // sees only their own subject allocations for each class.
  const classTeacherSubjects = teacher.classTeacherAssignment
    ? await prisma.classSubject.findMany({
        where: { classLevel: teacher.classTeacherAssignment.classLevel },
        include: { subject: { select: { id: true, name: true } } },
        orderBy: { subject: { name: "asc" } },
      })
    : [];

  const groupedCards = Array.from(
    cards.reduce((groups, card) => {
      const groupKey = `${card.classLevel}|${card.stream}`;
      const current = groups.get(groupKey) || {
        key: groupKey, classLevel: card.classLevel, stream: card.stream,
        learnerCount: card.learnerCount, isClassTeacher: false,
        subjects: [] as AssignmentCard[],
      };
      if (card.kind === "class") current.isClassTeacher = true;
      if (card.kind === "subject") current.subjects.push(card);
      groups.set(groupKey, current);
      return groups;
    }, new Map<string, { key: string; classLevel: string; stream: string; learnerCount: number; isClassTeacher: boolean; subjects: AssignmentCard[] }>())
  ).map(([, group]) => group);

  if (teacher.classTeacherAssignment) {
    const classGroup = groupedCards.find((group) =>
      group.classLevel === teacher.classTeacherAssignment!.classLevel &&
      group.stream === (teacher.classTeacherAssignment!.stream || "")
    );
    if (classGroup) {
      classGroup.subjects = classTeacherSubjects.map((item) => ({
        key: `subject|${item.classLevel}|${item.subjectId}|${classGroup.stream}`,
        classLevel: item.classLevel,
        stream: classGroup.stream,
        subjectId: item.subjectId,
        subjectName: item.subject.name,
        learnerCount: classGroup.learnerCount,
        kind: "subject" as const,
      }));
    }
  }

  const selectedGroup = groupedCards.find((group) => group.key === (searchParams.group || ""));

  const selectedClass = searchParams.classLevel || "";
  const selectedSubject = searchParams.subjectId || "";
  const selectedStream = searchParams.stream || "";
  const selectedScope = searchParams.scope || (selectedSubject ? "subject" : "class");
  const selectedCard = cards.find((card) =>
    card.classLevel === selectedClass &&
    (card.stream || "") === selectedStream &&
    (selectedScope === "subject"
      ? card.kind === "subject" && card.subjectId === selectedSubject
      : card.kind === "class")
  ) || (selectedScope === "subject" && teacher.classTeacherAssignment &&
    selectedClass === teacher.classTeacherAssignment.classLevel &&
    selectedStream === (teacher.classTeacherAssignment.stream || "")
      ? (() => {
          const item = classTeacherSubjects.find((subject) => subject.subjectId === selectedSubject);
          return item ? {
            key: `subject|${item.classLevel}|${item.subjectId}|${selectedStream}`,
            classLevel: item.classLevel,
            stream: selectedStream,
            subjectId: item.subjectId,
            subjectName: item.subject.name,
            learnerCount: 0,
            kind: "subject" as const,
          } : undefined;
        })()
      : undefined);

  if ((selectedClass || selectedSubject) && !selectedCard && !teacher.isHeadTeacher) {
    redirect("/teacher/learners");
  }

  const learnerSearch = (searchParams.search || "").trim().slice(0, 100);
  const learners = selectedCard
    ? await prisma.learnerProfile.findMany({
        where: {
          status: "ACTIVE",
          classLevel: selectedCard.classLevel,
          ...(selectedCard.stream ? { stream: selectedCard.stream } : {}),
          ...(learnerSearch ? { OR: [
            { firstName: { contains: learnerSearch, mode: "insensitive" } },
            { middleName: { contains: learnerSearch, mode: "insensitive" } },
            { lastName: { contains: learnerSearch, mode: "insensitive" } },
            { admissionNo: { contains: learnerSearch, mode: "insensitive" } },
          ] } : {}),
        },
        select: {
          id: true,
          admissionNo: true,
          firstName: true,
          middleName: true,
          lastName: true,
          classLevel: true,
          stream: true,
        },
        orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      })
    : [];

  const isAssignedClassTeacher = !teacher.isHeadTeacher && !!selectedCard && selectedCard.kind === "class" &&
    !!teacher.classTeacherAssignment &&
    teacher.classTeacherAssignment.classLevel === selectedCard.classLevel &&
    (teacher.classTeacherAssignment.stream || "") === selectedCard.stream;
  const classTermState = isAssignedClassTeacher
    ? await getCurrentClassTermThreeState(selectedCard!.classLevel, selectedCard!.stream || null)
    : null;
  const progressionUnlocked = !!classTermState?.eligible;
  const canSubmitTermThreeResults = !!classTermState?.term &&
    classTermState.term.status === "ACTIVE";

  const title = selectedCard
    ? selectedCard.kind === "subject"
      ? `${selectedCard.classLevel} · ${selectedCard.subjectName}`
      : `${selectedCard.classLevel} · Class register`
    : "My teaching assignments";

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:px-5 sm:py-8 print:max-w-none print:p-0">
      {searchParams.error === "results-incomplete" && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Some Term 3 end-of-term marks are missing, awaiting approval, or have pending changes. Complete and approve all class subject results before submitting.</p>}
      {searchParams.error === "results-submit-failed" && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">The class results could not be submitted. Refresh and try again.</p>}
      {searchParams.error === "no-current-year" && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">The Admin must set a current academic year before results can be submitted.</p>}
      {searchParams.error === "term-three-not-active" && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Class results can only be submitted while Term 3 is active.</p>}
      {searchParams.saved === "results-submitted" && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">Your class Term 3 results have been submitted for completion review.</p>}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Teacher workspace</p>
          <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {selectedCard ? title : "My teaching assignments"}
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
            {selectedCard
              ? `${learners.length} active learner(s) in this ${selectedCard.kind === "subject" ? "subject class" : "class register"}.`
              : "Choose one class or subject at a time. Learners from different classes are kept in separate registers."}
          </p>
        </div>
        <Link href={selectedCard ? (selectedCard.kind === "subject" ? `/teacher/learners?group=${encodeURIComponent(`${selectedCard.classLevel}|${selectedCard.stream}`)}` : "/teacher/learners") : "/teacher"} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
          {selectedCard ? "← Back to class menu" : "Teacher dashboard"}
        </Link>
      </header>

      {!selectedCard ? (
        <>
          {cards.length === 0 ? (
            <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-7 text-center">
              <p className="font-semibold text-slate-900">No teaching assignments yet</p>
              <p className="mt-1 text-sm text-slate-500">Ask Admin to assign your class or subjects.</p>
            </section>
          ) : (
            <section className="space-y-4">
              <form action="/teacher/learners" method="GET" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <label htmlFor="teacher-class-picker" className="mb-2 block text-sm font-semibold text-slate-800">Choose a class</label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select id="teacher-class-picker" name="group" defaultValue={selectedGroup?.key || ""} className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
                    <option value="">Choose class</option>
                    {groupedCards.map((group) => (
                      <option key={group.key} value={group.key}>{group.classLevel}{group.stream ? ` · ${group.stream}` : ""}{group.isClassTeacher ? " · Class teacher" : ""}</option>
                    ))}
                  </select>
                  <button type="submit" disabled={!selectedGroup && groupedCards.length === 0} className="min-h-12 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50">Show class</button>
                </div>
                <p className="mt-2 text-xs text-slate-500">Select one class to see only the subjects assigned to you there.</p>
              </form>
              {selectedGroup ? (
                <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-slate-900">{selectedGroup.classLevel}</h2>
                        {selectedGroup.isClassTeacher && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">Class teacher</span>}
                        {selectedGroup.stream && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{selectedGroup.stream}</span>}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{selectedGroup.learnerCount} active learners · {selectedGroup.subjects.length} assigned subject{selectedGroup.subjects.length === 1 ? "" : "s"}</p>
                    </div>
                    {selectedGroup.isClassTeacher && (
                      <Link href={`/teacher/learners?${new URLSearchParams({classLevel:selectedGroup.classLevel,stream:selectedGroup.stream,scope:"class"}).toString()}`} className="inline-flex min-h-11 items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Open full class register →</Link>
                    )}
                  </div>
                  <div className="space-y-4 p-4 sm:p-5">
                    {selectedGroup.subjects.length ? (
                      <form action="/teacher/learners" method="GET" className="space-y-3">
                        <input type="hidden" name="group" value={selectedGroup.key} />
                        <input type="hidden" name="classLevel" value={selectedGroup.classLevel} />
                        <input type="hidden" name="stream" value={selectedGroup.stream} />
                        <input type="hidden" name="scope" value="subject" />
                        <label htmlFor="teacher-subject-picker" className="block text-sm font-semibold text-slate-800">Choose a subject</label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <select id="teacher-subject-picker" name="subjectId" defaultValue="" required className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
                            <option value="" disabled>Select your subject</option>
                            {selectedGroup.subjects.map((subject) => (
                              <option key={subject.key} value={subject.subjectId}>{subject.subjectName}</option>
                            ))}
                          </select>
                          <button type="submit" className="min-h-12 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700">Open subject</button>
                        </div>
                        <p className="text-xs text-slate-500">{selectedGroup.isClassTeacher ? "As class teacher, you can select any subject allocated to this class." : "Only subjects assigned to you in this class are listed."}</p>
                      </form>
                    ) : (
                      <p className="text-sm text-slate-500">No subjects are currently assigned to you in this class.</p>
                    )}
                  </div>
                </article>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-9 text-center">
                  <p className="font-semibold text-slate-800">Choose a class to continue</p>
                  <p className="mt-1 text-sm text-slate-500">Your subjects and class register will appear here.</p>
                </div>
              )}
            </section>
          )}
          <p className="text-xs leading-5 text-slate-500">Your learner lists follow the class and subject allocations set by Admin. Adding or moving a learner is managed by Admin, and your registers update automatically.</p>
        </>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm print:overflow-visible print:border-0 print:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 sm:px-5">
            <div>
              <h2 className="font-bold text-slate-900">Learner register</h2>
              <p className="text-xs text-slate-500">{selectedCard.classLevel}{selectedCard.stream ? ` · ${selectedCard.stream}` : ""}{selectedCard.subjectName ? ` · ${selectedCard.subjectName}` : ""}</p>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">{learners.length} learners{learnerSearch ? " found" : ""}</span>
          </div>
          {selectedCard.kind === "class" && isAssignedClassTeacher && (
            <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-end sm:px-5">
              <form action="/teacher/learners" method="GET" className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
                <input type="hidden" name="classLevel" value={selectedCard.classLevel} />
                <input type="hidden" name="stream" value={selectedCard.stream} />
                <input type="hidden" name="scope" value="class" />
                <label htmlFor="class-learner-search" className="sr-only">Search learners by name or admission number</label>
                <input id="class-learner-search" name="search" type="search" defaultValue={learnerSearch} placeholder="Search learner name or admission number" className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm" />
                <button type="submit" className="min-h-11 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white">Search</button>
                {learnerSearch && <Link href={`/teacher/learners?${new URLSearchParams({classLevel:selectedCard.classLevel,stream:selectedCard.stream,scope:"class"}).toString()}`} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700">Clear</Link>}
              </form>
              <button type="button" onClick={undefined as never} className="hidden">Print</button>
              <a href="#teacher-class-list-print" onClick={(event) => { event.preventDefault(); window.print(); }} className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-indigo-200 bg-white px-4 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 print:hidden">Print / Save PDF</a>
            </div>
          )}
          {selectedCard.kind === "subject" && (
            <div className="flex flex-wrap gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
              <Link href={`/teacher/marks?classLevel=${encodeURIComponent(selectedCard.classLevel)}&subjectId=${encodeURIComponent(selectedCard.subjectId!)}&stream=${encodeURIComponent(selectedCard.stream)}`} className="inline-flex min-h-10 items-center rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white">Enter grades</Link>
              <Link href={`/teacher/subject-attendance?classLevel=${encodeURIComponent(selectedCard.classLevel)}&subjectId=${encodeURIComponent(selectedCard.subjectId!)}&stream=${encodeURIComponent(selectedCard.stream)}`} className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Lesson attendance</Link>
              <Link href={`/teacher/homework?classLevel=${encodeURIComponent(selectedCard.classLevel)}&subjectId=${encodeURIComponent(selectedCard.subjectId!)}`} className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Set homework</Link>
            </div>
          )}
          {isAssignedClassTeacher && (
            <div className="border-b border-slate-100 bg-indigo-50/60 px-4 py-3 sm:px-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Promotion and repeating</p>
                  <p className="text-xs text-slate-600">
                    {progressionUnlocked ? "Term 3 and your submitted class results are complete. Learner progression is now available." :
                      classTermState?.term?.status === "ACTIVE" && classTermState.submitted ? "Class results submitted. You can resubmit corrected results before Admin or the Head Teacher completes Term 3." :
                      classTermState?.term?.status === "ACTIVE" ? "Term 3 is active. Submit results after all allocated subject marks are approved." :
                      "Available only after Term 3 is completed and your class results are submitted."}
                  </p>
                </div>
                {canSubmitTermThreeResults && (
                  <form action={submitClassTermResultsAction}>
                    <button className="min-h-11 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white">{classTermState.submitted ? "Resubmit corrected Term 3 results" : "Submit Term 3 class results"}</button>
                  </form>
                )}
              </div>
            </div>
          )}
          <div id="teacher-class-list-print">
            <div className="hidden border-b border-slate-300 px-5 py-3 print:block">
              <h2 className="text-lg font-bold">{selectedCard.classLevel}{selectedCard.stream ? ` · ${selectedCard.stream}` : ""} — Class List</h2>
              <p className="text-xs">Learners: {learners.length}{learnerSearch ? ` · Filter: ${learnerSearch}` : ""}</p>
            </div>
            {learners.length === 0 ? (
              <p className="p-7 text-center text-sm text-slate-500">{learnerSearch ? "No learners match your search." : "No active learners are currently assigned to this class or stream."}</p>
            ) : (
              <div className="divide-y divide-slate-100 print:divide-slate-300">
                {learners.map((learner, index) => (
                  <div key={learner.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-5 print:flex-row print:gap-3 print:py-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700 print:bg-white print:text-black">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/teacher/learners/${learner.id}`} className="block break-words text-sm font-semibold text-slate-900 hover:text-indigo-700 print:text-black print:no-underline">{[learner.firstName, learner.middleName, learner.lastName].filter(Boolean).join(" ")}</Link>
                      <p className="mt-0.5 text-xs text-slate-500 print:text-black">{learner.admissionNo}{learner.stream ? ` · ${learner.stream}` : ""}</p>
                    </div>
                    {selectedCard.kind === "class" && (
                      <div className="flex flex-wrap gap-2 print:hidden">
                        <Link href={`/reports/${learner.id}`} className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">View performance</Link>
                        {isAssignedClassTeacher && (progressionUnlocked
                          ? <Link href={`/teacher/progressions?learnerId=${encodeURIComponent(learner.id)}`} className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white">Promote / repeat</Link>
                          : <button type="button" disabled title="Available after Term 3 completion and class results submission" className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-400">Promote / repeat</button>)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
