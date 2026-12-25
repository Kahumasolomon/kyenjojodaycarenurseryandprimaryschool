import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import MaterialUploadForm from "@/components/teacher/MaterialUploadForm";
import { uploadTeacherMaterialAction } from "./actions";
import MaterialDeleteButton from "@/components/teacher/MaterialDeleteButton";

export const dynamic = "force-dynamic";

export default async function TeacherMaterialsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true, subjectAssignments: { include: { subject: true } } },
  });
  if (!teacher) return <main className="mx-auto max-w-4xl p-6"><p>Teacher profile not found. Please contact the Admin.</p></main>;

  const allowedClasses = teacher.isHeadTeacher
    ? await prisma.classSubject.findMany({ distinct: ["classLevel"], select: { classLevel: true }, orderBy: { classLevel: "asc" } })
    : [
        ...(teacher.classTeacherAssignment ? [{ classLevel: teacher.classTeacherAssignment.classLevel }] : []),
        ...teacher.subjectAssignments.map((item) => ({ classLevel: item.classLevel })),
      ];
  const classes = Array.from(new Set(allowedClasses.map((item) => item.classLevel))).sort();

  const subjects = teacher.isHeadTeacher
    ? await prisma.classSubject.findMany({
        include: { subject: { select: { name: true } } },
        orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }],
      })
    : await prisma.classSubject.findMany({
        where: {
          OR: [
            ...(teacher.classTeacherAssignment ? [{ classLevel: teacher.classTeacherAssignment.classLevel }] : []),
            ...teacher.subjectAssignments.map((item) => ({ classLevel: item.classLevel, subjectId: item.subjectId })),
          ],
        },
        include: { subject: { select: { name: true } } },
        orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }],
      });

  const materials = await prisma.learningMaterial.findMany({
    where: { teacherId: teacher.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Learning Materials</h1>
          <p className="text-sm text-gray-600">Upload PDF notes, worksheets and revision work for your assigned learners.</p>
        </div>
        <a href="/teacher" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-gray-100 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2">Teacher Portal</a>
      </div>

      {classes.length === 0 ? (
        <p className="rounded border bg-white p-4 text-sm text-gray-600">No class or subject assignments are linked to your account yet. Ask the Admin to assign your classes or subjects.</p>
      ) : (
        <MaterialUploadForm
          action={uploadTeacherMaterialAction}
          classes={classes.map((value) => ({ value, label: value }))}
          subjects={subjects.map((item) => ({ value: item.subjectId, label: item.classLevel + " — " + item.subject.name }))}
        />
      )}

      <section className="space-y-3">
        <h2 className="font-semibold text-primary">My uploaded materials</h2>
        {materials.length === 0 ? <p className="rounded border bg-white p-4 text-sm text-gray-500">You have not uploaded any materials yet.</p> : (
          <div className="space-y-3">
            {materials.map((item) => (
              <article key={item.id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-semibold">{item.title}</h3>
                  <p className="text-xs text-gray-600">{item.classLevel}{item.subject ? " · " + item.subject : " · General"} · PDF · {item.createdAt.toLocaleDateString()}</p>
                  {item.description && <p className="mt-1 break-words text-sm text-gray-600">{item.description}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a href={item.fileUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2">Download PDF</a>
                  <MaterialDeleteButton materialId={item.id} />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
