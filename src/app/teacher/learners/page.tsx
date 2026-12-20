import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";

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
  searchParams: { classLevel?: string; subjectId?: string; stream?: string; scope?: string };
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
  );

  if ((selectedClass || selectedSubject) && !selectedCard && !teacher.isHeadTeacher) {
    redirect("/teacher/learners");
  }

  const learners = selectedCard
    ? await prisma.learnerProfile.findMany({
        where: {
          status: "ACTIVE",
          classLevel: selectedCard.classLevel,
          ...(selectedCard.stream ? { stream: selectedCard.stream } : {}),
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

  const title = selectedCard
    ? selectedCard.kind === "subject"
      ? `${selectedCard.classLevel} · ${selectedCard.subjectName}`
      : `${selectedCard.classLevel} · Class register`
    : "My teaching assignments";

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:px-5 sm:py-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Teacher workspace</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {selectedCard ? title : "My teaching assignments"}
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
            {selectedCard
              ? `${learners.length} active learner(s) in this ${selectedCard.kind === "subject" ? "subject class" : "class register"}.`
              : "Choose one class or subject at a time. Learners from different classes are kept in separate registers."}
          </p>
        </div>
        <Link href={selectedCard ? "/teacher/learners" : "/teacher"} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
          {selectedCard ? "← All assignments" : "Teacher dashboard"}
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
            <section className="space-y-3">
              {groupedCards.map((group) => (
                <article key={group.key} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-slate-900">{group.classLevel}</h2>
                        {group.isClassTeacher && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">Class teacher</span>}
                        {group.stream && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{group.stream}</span>}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{group.learnerCount} active learners · {group.subjects.length} assigned subject{group.subjects.length === 1 ? "" : "s"}</p>
                    </div>
                    {group.isClassTeacher && (
                      <Link href={`/teacher/learners?${new URLSearchParams({classLevel:group.classLevel,stream:group.stream,scope:"class"}).toString()}`} className="inline-flex min-h-10 items-center rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Full class register →</Link>
                    )}
                  </div>
                  <div className="p-3 sm:p-4">
                    {group.subjects.length ? (
                      <>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Your subjects in this class</p>
                        <div className="flex flex-wrap gap-2">
                          {group.subjects.map((subject) => {
                            const params = new URLSearchParams({classLevel:subject.classLevel,stream:subject.stream,scope:"subject",subjectId:subject.subjectId!});
                            return <Link key={subject.key} href={`/teacher/learners?${params.toString()}`} className="inline-flex min-h-10 items-center rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-800 hover:border-indigo-300 hover:bg-indigo-100">{subject.subjectName} →</Link>;
                          })}
                        </div>
                      </>
                    ) : <p className="text-sm text-slate-500">You are assigned as the class teacher. No subject-teaching assignments are linked to you in this class.</p>}
                  </div>
                </article>
              ))}
            </section>
          )}
          <p className="text-xs leading-5 text-slate-500">Your learner lists follow the class and subject allocations set by Admin. Adding or moving a learner is managed by Admin, and your registers update automatically.</p>
        </>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 sm:px-5">
            <div>
              <h2 className="font-bold text-slate-900">Learner register</h2>
              <p className="text-xs text-slate-500">{selectedCard.classLevel}{selectedCard.stream ? ` · ${selectedCard.stream}` : ""}{selectedCard.subjectName ? ` · ${selectedCard.subjectName}` : ""}</p>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">{learners.length} learners</span>
          </div>
          {selectedCard.kind === "subject" && (
            <div className="flex flex-wrap gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
              <Link href={`/teacher/marks?classLevel=${encodeURIComponent(selectedCard.classLevel)}&subjectId=${encodeURIComponent(selectedCard.subjectId!)}&stream=${encodeURIComponent(selectedCard.stream)}`} className="inline-flex min-h-10 items-center rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white">Enter grades</Link>
              <Link href={`/teacher/subject-attendance?classLevel=${encodeURIComponent(selectedCard.classLevel)}&subjectId=${encodeURIComponent(selectedCard.subjectId!)}&stream=${encodeURIComponent(selectedCard.stream)}`} className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Lesson attendance</Link>
              <Link href={`/teacher/homework?classLevel=${encodeURIComponent(selectedCard.classLevel)}&subjectId=${encodeURIComponent(selectedCard.subjectId!)}`} className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Set homework</Link>
            </div>
          )}
          {learners.length === 0 ? (
            <p className="p-7 text-center text-sm text-slate-500">No active learners are currently assigned to this class or stream.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {learners.map((learner, index) => (
                <div key={learner.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">{index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/teacher/learners/${learner.id}`} className="block truncate text-sm font-semibold text-slate-900 hover:text-indigo-700">{[learner.firstName, learner.middleName, learner.lastName].filter(Boolean).join(" ")}</Link>
                    <p className="mt-0.5 text-xs text-slate-500">{learner.admissionNo}{learner.stream ? ` · ${learner.stream}` : ""}</p>
                  </div>
                  {selectedCard.kind === "class" && (
                    <Link href={`/reports/${learner.id}`} className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">Report</Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
