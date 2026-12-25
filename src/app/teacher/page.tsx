import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import TeacherAttendanceClient from "./TeacherAttendanceClient";
import { getCurrentAcademicTerm } from "@/lib/academic-terms";

export const dynamic = "force-dynamic";

type SubjectScope = {
  subjectId: string;
  subjectName: string;
  classLevel: string;
  stream: string;
};

export default async function TeacherDashboard() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: {
      classTeacherAssignment: true,
      subjectAssignments: { include: { subject: true } },
    },
  });

  if (!teacher) {
    return <p className="rounded-2xl border border-rose-200 bg-white p-5 text-sm text-rose-700">Teacher profile not found. Please contact the Admin.</p>;
  }

  const currentAcademicYear = await prisma.academicYear.findFirst({ where: { isCurrent: true }, select: { id: true, name: true } });
  const activeTerm = currentAcademicYear ? await getCurrentAcademicTerm(currentAcademicYear.id) : null;
  const classLevel = teacher.classTeacherAssignment?.classLevel || null;
  const classStream = teacher.classTeacherAssignment?.stream || null;

  const learners = await prisma.learnerProfile.findMany({
    where: {
      status: "ACTIVE",
      ...(teacher.isHeadTeacher
        ? {}
        : classLevel
          ? { classLevel, ...(classStream ? { stream: classStream } : {}) }
          : { id: "__no_class_teacher_assignment__" }),
    },
    orderBy: [{ classLevel: "asc" }, { firstName: "asc" }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      admissionNo: true,
      medicalAlert: true,
      classLevel: true,
      stream: true,
    },
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const existingAttendanceData = await prisma.attendance.findMany({
    where: { date: today, teacherId: teacher.id },
  });
  const existingAttendance: Record<string, string> = {};
  existingAttendanceData.forEach((item) => {
    existingAttendance[item.learnerId] = item.status;
  });

  let subjectScopes: SubjectScope[] = teacher.subjectAssignments.map((item) => ({
    subjectId: item.subjectId,
    subjectName: item.subject.name,
    classLevel: item.classLevel,
    stream: item.stream || "",
  }));

  if (teacher.isHeadTeacher) {
    const classSubjects = await prisma.classSubject.findMany({
      include: { subject: { select: { name: true } } },
      orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }],
    });
    subjectScopes = classSubjects.map((item) => ({
      subjectId: item.subjectId,
      subjectName: item.subject.name,
      classLevel: item.classLevel,
      stream: "",
    }));
  }

  subjectScopes = Array.from(new Map(subjectScopes.map((item) => [
    `${item.classLevel}|${item.subjectId}|${item.stream}`,
    item,
  ])).values());

  const subjectIds = Array.from(new Set(subjectScopes.map((item) => item.subjectId)));
  const marks = subjectIds.length
    ? await prisma.mark.findMany({
        where: {
          teacherId: teacher.id,
          subjectId: { in: subjectIds },
          learner: { status: "ACTIVE" },
        },
        include: {
          subject: { select: { name: true } },
          learner: { select: { firstName: true, lastName: true, classLevel: true, stream: true } },
          exam: { select: { id: true, name: true, term: true, year: true, createdAt: true } },
        },
        orderBy: { exam: { createdAt: "desc" } },
      })
    : [];

  const performanceGroups = new Map<string, {
    subjectName: string;
    classLevel: string;
    examId: string;
    examLabel: string;
    scores: number[];
    bestPupil: { name: string; score: number } | null;
  }>();

  for (const mark of marks) {
    const scope = subjectScopes.find((item) =>
      item.subjectId === mark.subjectId &&
      item.classLevel === mark.learner.classLevel &&
      (!item.stream || item.stream === (mark.learner.stream || ""))
    );
    if (!scope) continue;

    const key = `${scope.classLevel}|${scope.subjectId}|${scope.stream}`;
    const existing = performanceGroups.get(key);
    if (existing && existing.examId !== mark.examId) continue;

    const group = existing || {
      subjectName: scope.subjectName,
      classLevel: scope.classLevel,
      examId: mark.examId,
      examLabel: `${mark.exam.name} · ${mark.exam.term} ${mark.exam.year}`,
      scores: [],
      bestPupil: null,
    };
    group.scores.push(mark.score);
    if (!group.bestPupil || mark.score > group.bestPupil.score) {
      group.bestPupil = {
        name: `${mark.learner.firstName} ${mark.learner.lastName}`,
        score: mark.score,
      };
    }
    performanceGroups.set(key, group);
  }

  const performance = Array.from(performanceGroups.values()).sort((a, b) =>
    a.classLevel.localeCompare(b.classLevel) || a.subjectName.localeCompare(b.subjectName)
  );
  const [homeworkCount, materialCount, timetable] = await Promise.all([
    prisma.homework.count({ where: { teacherId: teacher.id } }),
    prisma.learningMaterial.count({ where: { teacherId: teacher.id } }),
    prisma.timetable.findMany({ where: { teacher: user.name }, orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }], take: 30 }),
  ]);
  const assignedSubjectCount = new Set(subjectScopes.map((item) => item.subjectId)).size;
  const assignedClassCount = new Set(subjectScopes.map((item) => item.classLevel)).size;

  return (
    <div className="space-y-5 sm:space-y-7">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-indigo-800 px-4 py-5 text-white shadow-sm sm:rounded-3xl sm:px-7 sm:py-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200">Teacher workspace</p>
        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Welcome, {user.name}</h1>
            <p className="mt-2 max-w-2xl text-sm text-indigo-100">Your teaching overview, class attendance and learner progress in one place.</p>
          </div>
          <Link href="/teacher/marks" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-indigo-900 transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-900">
            Enter learner grades
          </Link>
        </div>
      </section>

      <section className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-950"><span className="font-semibold">Current academic period:</span> {currentAcademicYear ? currentAcademicYear.name + (activeTerm ? " · " + activeTerm.name : " · No active term set") : "No current academic year set"}</section>

      <section aria-label="Teacher quick access" className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Quick access</h2>
          <p className="mt-1 text-sm text-slate-500">Open the tools you use most during the school day.</p>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
          {[
            { href: "/teacher/learners", title: "My learners", detail: "Class list and learner records", icon: "👥" },
            { href: "/teacher/marks", title: "Grades", detail: "Record and review marks", icon: "📊" },
            { href: "/teacher/homework", title: "Homework", detail: "Set and review assignments", icon: "📝" },
            { href: "/messages", title: "Messages", detail: "Parents, staff and groups", icon: "💬" },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="group flex min-h-28 flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-indigo-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 sm:min-h-32 sm:rounded-2xl sm:p-4">
              <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-lg text-indigo-700">{item.icon}</span>
              <span className="mt-3 block text-sm font-bold text-slate-900 group-hover:text-indigo-700">{item.title}</span>
              <span className="mt-1 block text-xs leading-relaxed text-slate-500">{item.detail}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-label="Teaching overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Active learners", value: learners.length, hint: teacher.isHeadTeacher ? "Across the school" : "In your class register" },
          { label: "Subjects", value: assignedSubjectCount, hint: teacher.isHeadTeacher ? "Across the school" : "Assigned to you" },
          { label: "Classes", value: assignedClassCount, hint: teacher.isHeadTeacher ? "Across the school" : "Your teaching allocation" },
          { label: "Homework posted", value: homeworkCount, hint: `${materialCount} learning materials uploaded` },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:rounded-2xl sm:p-5">
            <p className="text-xs font-medium text-slate-500 sm:text-sm">{item.label}</p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{item.value}</p>
            <p className="mt-1 text-xs text-slate-500">{item.hint}</p>
          </div>
        ))}
      </section>

      <details className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
          <span><span className="block text-base font-bold text-slate-900">Subject performance</span><span className="mt-0.5 block text-xs text-slate-500">{performance.length} subject summaries · latest recorded exam</span></span><span aria-hidden="true" className="text-slate-400">⌄</span>
        </summary>
        <div className="mt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-500">Class averages and highest-scoring learner from the latest exam with marks you recorded.</p>
          <Link href="/teacher/marks" className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2">Manage grades <span aria-hidden="true">→</span></Link>
        </div>

        {performance.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center">
            <p className="font-semibold text-slate-800">No subject results to show yet</p>
            <p className="mx-auto mt-1 max-w-lg text-sm text-slate-500">Once you record marks for an exam, each assigned subject will show its class average and top-performing learner here.</p>
            <Link href="/teacher/marks" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2">Go to grades</Link>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {performance.map((item) => {
              const average = item.scores.reduce((sum, score) => sum + score, 0) / item.scores.length;
              return (
                <article key={`${item.classLevel}-${item.subjectName}-${item.examId}`} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-bold text-slate-900">{item.subjectName}</h3>
                      <p className="mt-1 text-xs text-slate-500">{item.classLevel} · {item.examLabel}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">{item.scores.length} results</span>
                  </div>
                  <div className="mt-5">
                    <p className="text-xs font-medium text-slate-500">Class average</p>
                    <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{average.toFixed(1)}<span className="ml-1 text-base font-medium text-slate-400">/ 100</span></p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.max(0, Math.min(100, average))}%` }} />
                    </div>
                  </div>
                  {item.bestPupil && (
                    <div className="mt-5 rounded-xl bg-emerald-50 px-3 py-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Top learner</p>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="min-w-0 break-words text-sm font-semibold text-emerald-950">{item.bestPupil.name}</p>
                        <p className="shrink-0 text-sm font-bold tabular-nums text-emerald-800">{item.bestPupil.score}/100</p>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        </div>
      </details>

      <details className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span><span className="block text-base font-bold text-slate-900">My teaching timetable</span><span className="mt-0.5 block text-xs text-slate-500">{timetable.length} scheduled lessons</span></span><span aria-hidden="true" className="text-slate-400">⌄</span>
        </summary>
        <div className="mt-4 space-y-3">
        <p className="text-sm text-slate-500">Lessons assigned to your teacher name in the school timetable.</p>
        {timetable.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">
            No timetable lessons are linked to your account name yet. Ask the Admin to check that your name matches the teacher name entered in the timetable.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="divide-y divide-slate-100">
              {timetable.map((lesson) => (
                <div key={lesson.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[1fr_1fr_auto] sm:px-5">
                  <div>
                    <p className="font-semibold text-slate-900">{lesson.subject}</p>
                    <p className="text-xs text-slate-500">{lesson.classLevel}</p>
                  </div>
                  <p className="text-sm text-slate-600 sm:text-left">{lesson.dayOfWeek}</p>
                  <p className="text-right text-xs font-semibold tabular-nums text-indigo-700 sm:text-sm">{lesson.startTime}–{lesson.endTime}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>
      </details>

      {(teacher.isHeadTeacher || classLevel) ? (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Daily class attendance</h2>
            <p className="mt-1 text-sm text-slate-500">Mark and save today's class register below.</p>
          </div>
          <TeacherAttendanceClient learners={learners} existingAttendance={existingAttendance} />
        </section>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          You do not have a class-teacher assignment yet. You can record attendance for your allocated subjects from <Link href="/teacher/subject-attendance" className="font-semibold text-indigo-700 underline">Subject attendance</Link>.
        </div>
      )}
    </div>
  );
}
