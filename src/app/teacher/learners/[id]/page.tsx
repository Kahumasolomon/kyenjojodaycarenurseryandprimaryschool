import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function TeacherLearnerProfilePage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true, subjectAssignments: true },
  });
  if (!teacher) redirect("/login");

  const learner = await prisma.learnerProfile.findUnique({
    where: { id: params.id },
    include: {
      admissionAcademicYear: true,
      admissionTerm: true,
      guardians: { include: { guardian: { include: { user: { select: { name: true } } } } } },
      attendances: { orderBy: { date: "desc" }, take: 10 },
      marks: { include: { subject: true, exam: true }, orderBy: { exam: { year: "desc" } }, take: 12 },
      gateLogs: { include: { collector: true }, orderBy: { timestamp: "desc" }, take: 5 },
    },
  });
  if (!learner) notFound();

  const classMatch = teacher.classTeacherAssignment?.classLevel === learner.classLevel
    && (!teacher.classTeacherAssignment.stream || teacher.classTeacherAssignment.stream === learner.stream);
  const subjectMatch = teacher.subjectAssignments.some((assignment) =>
    assignment.classLevel === learner.classLevel
    && (!assignment.stream || assignment.stream === learner.stream)
  );
  if (!teacher.isHeadTeacher && !classMatch && !subjectMatch) notFound();

  const fullName = [learner.firstName, learner.middleName, learner.lastName].filter(Boolean).join(" ");

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-3 py-5 sm:px-5 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/teacher/learners" className="text-xs font-semibold text-indigo-700 hover:underline">← My learners</Link>
          <h1 className="mt-2 break-words text-2xl font-bold text-slate-900">{fullName}</h1>
          <p className="mt-1 break-words text-sm text-slate-500">{learner.admissionNo} · {learner.classLevel}{learner.stream ? " · " + learner.stream : ""}</p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">{learner.status}</span>
      </div>

      {learner.medicalAlert && (
        <section className="rounded-xl border border-rose-200 bg-rose-50 p-4">
          <h2 className="text-sm font-bold text-rose-900">Important medical alert</h2>
          <p className="mt-1 text-sm text-rose-800">{learner.medicalAlert}</p>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Learner information</h2>
          <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div><dt className="text-slate-500">Date of birth</dt><dd className="mt-1 font-semibold text-slate-800">{learner.dateOfBirth?.toLocaleDateString("en-GB") || "Not recorded"}</dd></div>
            <div><dt className="text-slate-500">Admitted in</dt><dd className="mt-1 font-semibold text-slate-800">{learner.admissionAcademicYear ? learner.admissionAcademicYear.name + (learner.admissionTerm ? " · " + learner.admissionTerm.name : "") : "Not linked to calendar"}</dd></div>
            <div><dt className="text-slate-500">Sex</dt><dd className="mt-1 font-semibold text-slate-800">{learner.sex || "Not recorded"}</dd></div>
            <div><dt className="text-slate-500">Boarding</dt><dd className="mt-1 font-semibold text-slate-800">{learner.boardingStatus}</dd></div>
            <div><dt className="text-slate-500">Bus route</dt><dd className="mt-1 font-semibold text-slate-800">{learner.busRoute || "Not assigned"}</dd></div>
            <div><dt className="text-slate-500">House</dt><dd className="mt-1 font-semibold text-slate-800">{learner.house || "Not assigned"}</dd></div>
            <div><dt className="text-slate-500">Nationality</dt><dd className="mt-1 font-semibold text-slate-800">{learner.nationality || "Not recorded"}</dd></div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Health and support information</h2>
          <dl className="space-y-3 text-xs">
            <div><dt className="font-semibold text-slate-500">Sickness / health notes</dt><dd className="mt-1 text-slate-800">{learner.sickness || "No notes recorded"}</dd></div>
            <div><dt className="font-semibold text-slate-500">Allergies</dt><dd className="mt-1 text-slate-800">{learner.allergies || "None recorded"}</dd></div>
            <div><dt className="font-semibold text-slate-500">Special needs</dt><dd className="mt-1 text-slate-800">{learner.specialNeeds || "None recorded"}</dd></div>
            <div><dt className="font-semibold text-slate-500">Emergency contact</dt><dd className="mt-1 text-slate-800">{learner.emergencyName || "Not recorded"}{learner.emergencyPhone ? " · " + learner.emergencyPhone : ""}</dd></div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Parent / guardian contacts</h2>
          {learner.guardians.length ? <div className="space-y-3">{learner.guardians.map(({ guardian }) => (
            <div key={guardian.id} className="rounded-lg bg-slate-50 p-3 text-xs">
              <p className="font-semibold text-slate-800">{guardian.user?.name || "Guardian"}</p>
              <p className="mt-1 text-slate-600">{guardian.phone || "No phone recorded"}{guardian.relationship ? " · " + guardian.relationship : ""}</p>
            </div>
          ))}</div> : <p className="text-xs text-slate-500">No guardian account linked.</p>}
          {(learner.motherName || learner.fatherName) && <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
            {learner.motherName && <p>Mother: {learner.motherName}{learner.motherPhone ? " · " + learner.motherPhone : ""}</p>}
            {learner.fatherName && <p className="mt-1">Father: {learner.fatherName}{learner.fatherPhone ? " · " + learner.fatherPhone : ""}</p>}
          </div>}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Recent attendance</h2>
          {learner.attendances.length ? <div className="space-y-2">{learner.attendances.map((record) => (
            <div key={record.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
              <span className="text-slate-600">{record.date.toLocaleDateString("en-GB")}</span>
              <span className="font-bold text-slate-800">{record.status}</span>
            </div>
          ))}</div> : <p className="text-xs text-slate-500">No attendance records yet.</p>}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Recent academic results</h2>
            <Link href={`/reports/${learner.id}`} className="text-xs font-semibold text-indigo-700 hover:underline">Open report card</Link>
          </div>
          {learner.marks.length ? <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{learner.marks.map((mark) => (
            <div key={mark.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs">
              <div className="min-w-0"><p className="break-words font-semibold text-slate-800">{mark.subject.name}</p><p className="text-slate-500">{mark.exam.name} · {mark.exam.term}</p></div>
              <span className="shrink-0 font-bold text-slate-900">{mark.score}%</span>
            </div>
          ))}</div> : <p className="text-xs text-slate-500">No marks have been published.</p>}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Recent gate activity</h2>
          {learner.gateLogs.length ? <div className="grid gap-2 sm:grid-cols-2">{learner.gateLogs.map((log) => (
            <div key={log.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
              <p className="font-semibold text-slate-800">{log.type} · {log.timestamp.toLocaleString("en-GB")}</p>
              <p className="mt-1 text-slate-500">{log.collector?.name || "No collector recorded"}</p>
            </div>
          ))}</div> : <p className="text-xs text-slate-500">No gate activity recorded.</p>}
        </section>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-500">Learner information is confidential. Use it only for your assigned teaching and learner-support responsibilities.</p>
    </main>
  );
}
