import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import TeacherAssignmentForms from "./TeacherAssignmentForms";
import { getSchoolStreams } from "@/lib/streams";

export const dynamic = "force-dynamic";

export default async function TeacherAssignmentsPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const teacher = await prisma.user.findFirst({
    where: { id: params.id, role: "TEACHER" },
    include: {
      teacherProfile: {
        include: {
          classTeacherAssignment: true,
          subjectAssignments: { include: { subject: true }, orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }] },
        },
      },
    },
  });
  if (!teacher?.teacherProfile) notFound();

  const [subjects, classSubjectRows, streams] = await Promise.all([
    prisma.subject.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.classSubject.findMany({ select: { classLevel: true, subjectId: true } }),
    getSchoolStreams(),
  ]);
  const subjectsByClass = classSubjectRows.reduce<Record<string, string[]>>((map, row) => {
    (map[row.classLevel] ||= []).push(row.subjectId);
    return map;
  }, {});

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link href="/admin/teachers" className="text-sm text-primary underline">← Back to teachers</Link>
        <h1 className="mt-2 font-serif text-2xl font-bold text-primary">Manage Teacher Assignments</h1>
        <p className="text-sm text-gray-600">{teacher.name} · {teacher.email}{teacher.teacherProfile.isHeadTeacher ? " · Head Teacher" : ""}</p>
      </div>
      <TeacherAssignmentForms
        teacherId={teacher.teacherProfile.id}
        userId={teacher.id}
        classTeacher={teacher.teacherProfile.classTeacherAssignment}
        subjects={subjects}
        subjectsByClass={subjectsByClass}
        assignments={teacher.teacherProfile.subjectAssignments}
        streams={streams}
      />
    </div>
  );
}
