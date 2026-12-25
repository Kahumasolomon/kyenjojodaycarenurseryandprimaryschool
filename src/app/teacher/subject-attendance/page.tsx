import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import SubjectAttendanceClient from "./SubjectAttendanceClient";
import { getCurrentAcademicTerm } from "@/lib/academic-terms";

export const dynamic = "force-dynamic";

export default async function SubjectAttendancePage({ searchParams }: { searchParams: { classLevel?: string; subjectId?: string; stream?: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { subjectAssignments: { include: { subject: true } } },
  });
  if (!teacher) redirect("/login");

  const currentAcademicYear = await prisma.academicYear.findFirst({ where: { isCurrent: true }, select: { id: true, name: true } });
  const activeTerm = currentAcademicYear ? await getCurrentAcademicTerm(currentAcademicYear.id) : null;

  const assignments = teacher.isHeadTeacher
    ? (await prisma.classSubject.findMany({ include: { subject: true }, orderBy: [{ classLevel: "asc" }, { subject: { name: "asc" } }] }))
        .map((item) => ({ subjectId: item.subjectId, subjectName: item.subject.name, classLevel: item.classLevel, stream: "" }))
    : teacher.subjectAssignments.map((item) => ({
        subjectId: item.subjectId,
        subjectName: item.subject.name,
        classLevel: item.classLevel,
        stream: item.stream,
      }));

  const classLevels = Array.from(new Set(assignments.map((item) => item.classLevel)));
  const learners = classLevels.length
    ? await prisma.learnerProfile.findMany({
        where: { classLevel: { in: classLevels }, status: "ACTIVE" },
        select: { id: true, firstName: true, lastName: true, admissionNo: true, classLevel: true, stream: true },
        orderBy: [{ classLevel: "asc" }, { firstName: "asc" }],
      })
    : [];

  const requested = assignments.find((item) =>
    item.classLevel === searchParams.classLevel &&
    item.subjectId === searchParams.subjectId &&
    (item.stream || "") === (searchParams.stream || "")
  );
  const initialSelectedKey = requested
    ? `${requested.subjectId}|${requested.classLevel}|${requested.stream}`
    : undefined;

  return (
    <main className="mx-auto w-full max-w-4xl space-y-4 px-3 py-4 sm:space-y-5 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Subject Class Attendance</h1>
          <p className="text-sm text-gray-600">Welcome, {user.name}</p>
          <p className="mt-1 text-xs font-medium text-indigo-700">Current academic period: {currentAcademicYear ? `${currentAcademicYear.name} · ${activeTerm?.name || "No active term set"}` : "No current academic year set"}</p>
        </div>
        <a href="/teacher" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold">Teacher Portal</a>
      </div>
      <SubjectAttendanceClient assignments={assignments} learners={learners} initialSelectedKey={initialSelectedKey} />
    </main>
  );
}
