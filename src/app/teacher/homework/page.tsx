import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import HomeworkForm from "@/components/admin/HomeworkForm";
import { createHomeworkAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TeacherHomeworkPage({ searchParams }: { searchParams: { classLevel?: string; subjectId?: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: {
      classTeacherAssignment: true,
      subjectAssignments: { include: { subject: true } },
    },
  });
  if (!teacher) return <div className="rounded-2xl border bg-white p-5">Teacher profile not found. Please contact the Admin.</div>;

  let classSubjects: { classLevel: string; subjectId: string; subject: { name: string } }[] = [];
  if (teacher.isHeadTeacher) {
    classSubjects = await prisma.classSubject.findMany({ include: { subject: { select: { name: true } } } });
  } else {
    const assignedPairs = teacher.subjectAssignments.map((item) => ({ classLevel: item.classLevel, subjectId: item.subjectId }));
    classSubjects = assignedPairs.length
      ? await prisma.classSubject.findMany({
          where: { OR: assignedPairs },
          include: { subject: { select: { name: true } } },
        })
      : [];
  }

  const assignments = Array.from(new Map(classSubjects.map((item) => [
    `${item.classLevel}|${item.subjectId}`,
    { value: `${item.classLevel}|${item.subjectId}`, label: `${item.classLevel} — ${item.subject.name}` },
  ])).values());

  const requestedKey = searchParams.classLevel && searchParams.subjectId ? `${searchParams.classLevel}|${searchParams.subjectId}` : undefined;
  const initialAssignmentKey = requestedKey && assignments.some((item) => item.value === requestedKey) ? requestedKey : undefined;

  const homeworks = await prisma.homework.findMany({
    where: { teacherId: teacher.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Teaching tools</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Homework</h1>
          <p className="mt-1 text-sm text-slate-500">Create clear assignments for the classes and subjects you teach.</p>
        </div>
        <HomeworkForm action={createHomeworkAction} assignments={assignments} initialAssignmentKey={initialAssignmentKey} />
      </section>

      <details className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recent assignments</h2>
            <p className="mt-1 text-sm text-slate-500">Homework you have shared with learners.</p>
          </div>
          <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{homeworks.length} total</span>
        </summary>
        <div className="mt-4 space-y-3">
        {homeworks.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {homeworks.map((homework) => (
              <article key={homework.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">{homework.title}</h3>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{homework.subject} · {homework.classLevel}</span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{homework.description}</p>
                <p className="mt-4 text-xs font-semibold text-rose-700">Due {homework.dueDate.toLocaleDateString()}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-7 text-center">
            <p className="font-semibold text-slate-800">No homework posted yet</p>
            <p className="mt-1 text-sm text-slate-500">Your new assignments will appear here after you publish them.</p>
          </div>
        )}
        </div>
      </details>
      <p className="text-xs text-slate-400">Use the portal navigation above to move between your teaching tools. <Link href="/teacher" className="inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-indigo-700 hover:bg-indigo-50 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2">Back to dashboard</Link></p>
    </div>
  );
}
