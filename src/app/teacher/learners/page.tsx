import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function TeacherLearnersPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true, subjectAssignments: true },
  });
  if (!teacher) redirect("/login");

  const isClassManager = teacher.isHeadTeacher || !!teacher.classTeacherAssignment;
  const scopes = [
    ...(teacher.classTeacherAssignment ? [{
      classLevel: teacher.classTeacherAssignment.classLevel,
      ...(teacher.classTeacherAssignment.stream ? { stream: teacher.classTeacherAssignment.stream } : {}),
    }] : []),
    ...teacher.subjectAssignments.map((item) => ({
      classLevel: item.classLevel,
      ...(item.stream ? { stream: item.stream } : {}),
    })),
  ];

  const learners = await prisma.learnerProfile.findMany({
    where: {
      status: "ACTIVE",
      ...(teacher.isHeadTeacher ? {} : scopes.length ? { OR: scopes } : { id: "__no_assigned_learners__" }),
    },
    select: { id: true, admissionNo: true, firstName: true, middleName: true, lastName: true, classLevel: true, stream: true },
    orderBy: [{ classLevel: "asc" }, { stream: "asc" }, { firstName: "asc" }],
  });

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">My Class Register</h1>
          <p className="text-sm text-gray-600">Learners in the classes and subjects assigned to you.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/teacher" className="rounded border px-3 py-2 text-sm">Teacher Portal</Link>
          {isClassManager && <Link href="/teacher/learners/new" className="rounded bg-primary px-3 py-2 text-sm font-semibold text-white">Add learner</Link>}
        </div>
      </div>
      <div className="rounded border bg-white p-4">
        <p className="mb-3 text-sm text-gray-600">{learners.length} active learner(s) in your assigned classes.</p>
        {learners.length === 0 ? <p className="py-6 text-center text-sm text-gray-500">No learners are currently linked to your class or subject assignments.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-gray-50 text-xs uppercase text-gray-600"><tr><th className="p-3">Admission No.</th><th className="p-3">Learner</th><th className="p-3">Class</th><th className="p-3">Action</th></tr></thead>
              <tbody>
                {learners.map((learner) => (
                  <tr key={learner.id} className="border-b last:border-0">
                    <td className="p-3">{learner.admissionNo}</td>
                    <td className="p-3 font-medium">{learner.firstName} {learner.middleName || ""} {learner.lastName}</td>
                    <td className="p-3">{learner.classLevel}{learner.stream ? " · " + learner.stream : ""}</td>
                    <td className="p-3">{isClassManager ? <Link href={`/teacher/learners/${learner.id}/edit`} className="text-primary underline">Edit basic details</Link> : <span className="text-xs text-gray-500">View only</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-xs text-gray-500">Subject teachers have view-only access. Only the Head Teacher or the assigned Class Teacher can add learners or edit basic names for a class. Sensitive learner records remain under Admin management.</p>
    </main>
  );
}
