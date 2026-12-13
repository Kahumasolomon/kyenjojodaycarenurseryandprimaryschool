import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import HomeworkForm from "@/components/admin/HomeworkForm";
import { createHomeworkAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TeacherHomeworkPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: {
      classTeacherAssignment: true,
      subjectAssignments: { include: { subject: true } },
    },
  });
  if (!teacher) return <div>Profile error.</div>;

  let classSubjects: { classLevel: string; subjectId: string; subject: { name: string } }[] = [];
  if (teacher.isHeadTeacher) {
    classSubjects = await prisma.classSubject.findMany({ include: { subject: { select: { name: true } } } });
  } else {
    const subjectIds = teacher.subjectAssignments.map((item) => item.subjectId);
    const assignedClassLevels = teacher.classTeacherAssignment ? [teacher.classTeacherAssignment.classLevel] : [];
    classSubjects = await prisma.classSubject.findMany({
      where: {
        OR: [
          { classLevel: { in: assignedClassLevels } },
          { classLevel: { in: teacher.subjectAssignments.map((item) => item.classLevel) }, subjectId: { in: subjectIds } },
        ],
      },
      include: { subject: { select: { name: true } } },
    });
    classSubjects = classSubjects.filter((item) =>
      teacher.classTeacherAssignment?.classLevel === item.classLevel ||
      teacher.subjectAssignments.some((assignment) => assignment.classLevel === item.classLevel && assignment.subjectId === item.subjectId)
    );
  }

  const assignments = Array.from(new Map(classSubjects.map((item) => [
    `${item.classLevel}|${item.subjectId}`,
    { value: `${item.classLevel}|${item.subjectId}`, label: `${item.classLevel} — ${item.subject.name}` },
  ])).values());

  const homeworks = await prisma.homework.findMany({
    where: { teacherId: teacher.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex flex-wrap gap-4">
        <a href="/teacher" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Class Attendance</a>
        <a href="/teacher/subject-attendance" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Subject Attendance</a>
        <a href="/teacher/marks" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Enter Grades</a>
        <a href="/teacher/homework" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white">Homework</a>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div><HomeworkForm action={createHomeworkAction} assignments={assignments} /></div>
        <div className="space-y-4">
          <h2 className="font-bold text-primary">Recent Assignments</h2>
          {homeworks.map((homework) => (
            <div key={homework.id} className="rounded border bg-white p-4">
              <div className="mb-2 flex items-start justify-between">
                <h3 className="font-semibold text-primary">{homework.title}</h3>
                <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-600">{homework.subject} · {homework.classLevel}</span>
              </div>
              <p className="mb-2 text-sm text-gray-700">{homework.description}</p>
              <p className="text-xs font-medium text-red-600">Due: {homework.dueDate.toLocaleDateString()}</p>
            </div>
          ))}
          {homeworks.length === 0 && <p className="text-sm text-gray-500">No homework posted yet.</p>}
        </div>
      </div>
    </div>
  );
}
