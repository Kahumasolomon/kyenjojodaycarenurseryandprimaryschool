import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { reviewMarkAction, reviewMarkChangeAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function MarkApprovalsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true },
  });
  if (!teacher || (!teacher.isHeadTeacher && !teacher.classTeacherAssignment)) {
    return <main className="mx-auto max-w-3xl p-6"><h1 className="text-2xl font-bold">Mark approvals</h1><p className="mt-2 text-sm text-slate-600">Only a class teacher or Head Teacher can approve marks.</p></main>;
  }
  const learnerScope = teacher.isHeadTeacher ? {} : {
    classLevel: teacher.classTeacherAssignment!.classLevel,
    ...(teacher.classTeacherAssignment!.stream ? { stream: teacher.classTeacherAssignment!.stream } : {}),
  };
  const [pendingMarks, pendingChanges] = await Promise.all([
    prisma.mark.findMany({
      where: { approvalStatus: "PENDING", learner: learnerScope },
      include: {
        learner: { select: { firstName: true, lastName: true, admissionNo: true, classLevel: true, stream: true } },
        subject: { select: { name: true } },
        exam: { select: { name: true, term: true, year: true } },
        teacher: { include: { user: { select: { name: true } } } },
      },
      orderBy: { submittedAt: "asc" },
    }),
    prisma.markChangeRequest.findMany({
      where: { status: "PENDING", mark: { learner: learnerScope } },
      include: {
        mark: {
          include: {
            learner: { select: { firstName: true, lastName: true, admissionNo: true, classLevel: true, stream: true } },
            subject: { select: { name: true } },
            exam: { select: { name: true, term: true, year: true } },
          },
        },
        requestedByTeacher: { include: { user: { select: { name: true } } } },
      },
      orderBy: { requestedAt: "asc" },
    }),
  ]);

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-3 py-5 sm:px-6 sm:py-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Assessment oversight</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Mark approvals</h1>
        <p className="mt-1 text-sm text-slate-500">New marks and subject-teacher changes stay out of official report cards until approved.</p>
      </header>
      <section className="space-y-3">
        <h2 className="font-bold text-slate-900">New marks ({pendingMarks.length})</h2>
        {pendingMarks.map((mark) => (
          <article key={mark.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">{mark.learner.firstName} {mark.learner.lastName} · {mark.subject.name}</p>
                <p className="mt-1 text-xs text-slate-500">{mark.learner.classLevel}{mark.learner.stream ? " · " + mark.learner.stream : ""} · {mark.exam.name} · {mark.exam.term} {mark.exam.year} · {mark.score}/100</p>
                <p className="mt-1 text-xs text-slate-500">Submitted by {mark.teacher.user?.name || "Teacher"} · {mark.learner.admissionNo}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <form action={reviewMarkAction.bind(null, mark.id, "APPROVED")}><button className="min-h-10 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white">Approve</button></form>
                <form action={reviewMarkAction.bind(null, mark.id, "DECLINED")}><button className="min-h-10 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700">Decline</button></form>
              </div>
            </div>
          </article>
        ))}
        {pendingMarks.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">No new marks are waiting for approval.</p>}
      </section>
      <section className="space-y-3">
        <h2 className="font-bold text-slate-900">Requested mark changes ({pendingChanges.length})</h2>
        {pendingChanges.map((request) => (
          <article key={request.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">{request.mark.learner.firstName} {request.mark.learner.lastName} · {request.mark.subject.name}</p>
                <p className="mt-1 text-xs text-slate-500">{request.mark.learner.classLevel} · {request.mark.exam.name} · {request.mark.exam.term} {request.mark.exam.year}</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">Existing {request.mark.score}/100 → Proposed {request.proposedScore}/100</p>
                <p className="mt-1 text-xs text-slate-500">Requested by {request.requestedByTeacher.user?.name || "Teacher"} · {request.mark.learner.admissionNo}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <form action={reviewMarkChangeAction.bind(null, request.id, "APPROVED")}><button className="min-h-10 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white">Approve</button></form>
                <form action={reviewMarkChangeAction.bind(null, request.id, "DECLINED")}><button className="min-h-10 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700">Decline</button></form>
              </div>
            </div>
          </article>
        ))}
        {pendingChanges.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">No mark changes are waiting for approval.</p>}
      </section>
    </main>
  );
}
