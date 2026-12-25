import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import MaterialUploadForm from "@/components/teacher/MaterialUploadForm";
import { uploadMaterialForTeacherAction } from "@/app/teacher/materials/actions";
import MaterialDeleteButton from "@/components/teacher/MaterialDeleteButton";

export const dynamic = "force-dynamic";

export default async function TeacherOverviewPage({ params }: { params: { id: string } }) {
  await requireAdmin();

  const teacher = await prisma.user.findFirst({
    where: { id: params.id, role: "TEACHER" },
    include: {
      teacherProfile: {
        include: {
          classTeacherAssignment: true,
          subjectAssignments: { include: { subject: true }, orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }] },
          materials: { orderBy: { createdAt: "desc" }, take: 20 },
          homeworks: { orderBy: { createdAt: "desc" }, take: 10 },
          attendances: {
            include: { learner: { select: { firstName: true, lastName: true, admissionNo: true, classLevel: true } } },
            orderBy: { date: "desc" },
            take: 10,
          },
          marks: {
            include: { learner: { select: { firstName: true, lastName: true, admissionNo: true } }, subject: true, exam: true },
            take: 10,
          },
        },
      },
    },
  });

  if (!teacher?.teacherProfile) notFound();

  const profile = teacher.teacherProfile;
  const timetable = await prisma.timetable.findMany({
    where: { teacher: teacher.name },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
  });
  const classSubjects = await prisma.classSubject.findMany({
    include: { subject: { select: { name: true } } },
    orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }],
  });
  const classLevels = Array.from(new Set([
    ...classSubjects.map((item) => item.classLevel),
    ...(profile.classTeacherAssignment ? [profile.classTeacherAssignment.classLevel] : []),
  ])).sort();

  return (
    <main className="mx-auto w-full max-w-6xl min-w-0 space-y-6 px-3 py-5 sm:px-6 sm:py-8">
      <div>
        <Link href="/admin/teachers" className="text-sm text-primary underline">← Back to teachers</Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="break-words font-serif text-2xl font-bold text-primary">{teacher.name}</h1>
            <p className="break-all text-sm text-gray-600">{teacher.email} · Teacher account</p>
            {profile.isHeadTeacher && <p className="mt-1 text-sm font-semibold text-indigo-700">Head Teacher</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/admin/teachers/${teacher.id}/edit`} className="rounded border px-3 py-2 text-sm">Edit profile</Link>
            <Link href={`/admin/teachers/${teacher.id}/assignments`} className="rounded bg-primary px-3 py-2 text-sm font-semibold text-white">Manage assignments</Link>
          </div>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded border bg-white p-4"><p className="text-xs text-gray-500">Class teacher assignment</p><p className="mt-1 font-semibold">{profile.classTeacherAssignment ? profile.classTeacherAssignment.classLevel + (profile.classTeacherAssignment.stream ? " · " + profile.classTeacherAssignment.stream : "") : "Not assigned"}</p></div>
        <div className="rounded border bg-white p-4"><p className="text-xs text-gray-500">Subjects assigned</p><p className="mt-1 font-semibold">{profile.subjectAssignments.length}</p></div>
        <div className="rounded border bg-white p-4"><p className="text-xs text-gray-500">PDF materials uploaded</p><p className="mt-1 font-semibold">{profile.materials.length}</p></div>
        <div className="rounded border bg-white p-4"><p className="text-xs text-gray-500">Homework entries</p><p className="mt-1 font-semibold">{profile.homeworks.length}</p></div>
      </section>

      <section className="rounded border bg-white p-4">
        <h2 className="mb-3 font-semibold text-primary">Teaching responsibilities</h2>
        <p className="mb-2 text-sm"><strong>Class:</strong> {profile.classTeacherAssignment ? profile.classTeacherAssignment.classLevel + (profile.classTeacherAssignment.stream ? " · " + profile.classTeacherAssignment.stream : "") : "No class teacher assignment"}</p>
        {profile.subjectAssignments.length ? (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {profile.subjectAssignments.map((item) => <li key={item.id}>{item.classLevel} · {item.subject.name}{item.stream ? " · " + item.stream : ""}</li>)}
          </ul>
        ) : <p className="text-sm text-gray-500">No subject assignments.</p>}
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div>
          <MaterialUploadForm
            action={uploadMaterialForTeacherAction}
            teacherUserId={teacher.id}
            classes={classLevels.map((value) => ({ value, label: value }))}
            subjects={classSubjects.map((item) => ({ value: item.subjectId, label: item.classLevel + " — " + item.subject.name }))}
          />
        </div>
        <div className="rounded border bg-white p-4">
          <h2 className="mb-3 font-semibold text-primary">Uploaded PDF materials</h2>
          {profile.materials.length === 0 ? <p className="text-sm text-gray-500">No materials uploaded yet.</p> : (
            <div className="space-y-3">
              {profile.materials.map((item) => (
                <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 border-b pb-3 last:border-0">
                  <div className="min-w-0 flex-1"><p className="break-words font-medium">{item.title}</p><p className="text-xs text-gray-500">{item.classLevel} · {item.subject || "General"} · {item.createdAt.toLocaleDateString()}</p>{item.description && <p className="mt-1 text-xs text-gray-600">{item.description}</p>}</div>
                  <div className="flex shrink-0 flex-col items-end gap-2"><a href={item.fileUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-primary underline">Download</a><MaterialDeleteButton materialId={item.id} /></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="rounded border bg-white p-4">
        <h2 className="mb-3 font-semibold text-primary">Timetable / lessons taught</h2>
        {timetable.length === 0 ? <p className="text-sm text-gray-500">No timetable lessons are currently linked to this teacher name.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b bg-gray-50"><tr><th className="p-2">Day</th><th className="p-2">Time</th><th className="p-2">Class</th><th className="p-2">Lesson</th></tr></thead><tbody>
            {timetable.map((item) => <tr key={item.id} className="border-b last:border-0"><td className="p-2">{item.dayOfWeek}</td><td className="p-2">{item.startTime}–{item.endTime}</td><td className="p-2">{item.classLevel}</td><td className="p-2">{item.subject}</td></tr>)}
          </tbody></table></div>
        )}
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded border bg-white p-4">
          <h2 className="mb-3 font-semibold text-primary">Recent homework</h2>
          {profile.homeworks.length === 0 ? <p className="text-sm text-gray-500">No homework recorded.</p> : profile.homeworks.map((item) => <div key={item.id} className="border-b py-2 last:border-0"><p className="font-medium">{item.title}</p><p className="text-xs text-gray-500">{item.classLevel} · {item.subject} · Due {item.dueDate.toLocaleDateString()}</p><p className="text-sm">{item.description}</p></div>)}
        </div>
        <div className="rounded border bg-white p-4">
          <h2 className="mb-3 font-semibold text-primary">Recent class attendance</h2>
          {profile.attendances.length === 0 ? <p className="text-sm text-gray-500">No attendance entries recorded by this teacher.</p> : profile.attendances.map((item) => <div key={item.id} className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm last:border-0"><span>{item.learner.firstName} {item.learner.lastName} · {item.learner.classLevel}</span><span className="whitespace-nowrap">{item.status} · {item.date.toLocaleDateString()}</span></div>)}
        </div>
      </section>

      <section className="rounded border bg-white p-4">
        <h2 className="mb-3 font-semibold text-primary">Recent marks entered</h2>
        {profile.marks.length === 0 ? <p className="text-sm text-gray-500">No marks recorded by this teacher.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm"><thead className="border-b bg-gray-50"><tr><th className="p-2">Learner</th><th className="p-2">Subject</th><th className="p-2">Exam</th><th className="p-2">Score</th></tr></thead><tbody>
              {profile.marks.map((item) => <tr key={item.id} className="border-b"><td className="p-2">{item.learner.firstName} {item.learner.lastName}</td><td className="p-2">{item.subject.name}</td><td className="p-2">{item.exam.name}</td><td className="p-2">{item.score}</td></tr>)}
            </tbody></table>
          </div>
        )}
      </section>
    </main>
  );
}
