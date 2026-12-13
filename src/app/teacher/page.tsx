import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import NotificationBell from "@/components/NotificationBell";
import TeacherAttendanceClient from "./TeacherAttendanceClient";

export const dynamic = "force-dynamic";

export default async function TeacherDashboard() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    include: { classTeacherAssignment: true },
  });

  if (!teacher) {
    return <main className="mx-auto max-w-4xl px-4 py-10"><p className="text-red-600">Teacher profile not found. Please contact the Admin.</p></main>;
  }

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
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const existingAttendanceData = await prisma.attendance.findMany({
    where: { date: today, teacherId: teacher.id }
  });

  const existingAttendance: Record<string, string> = {};
  existingAttendanceData.forEach(a => {
    existingAttendance[a.learnerId] = a.status;
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Welcome, {user.name}</h1>
          <p className="text-sm text-gray-600">{teacher.isHeadTeacher ? "Head Teacher · School-wide access" : classLevel ? `Class Teacher · ${classLevel} ${classStream || ""}` : "Subject Teacher"}</p>
        </div>
        <div className="flex items-center gap-4">
          <NotificationBell />
          <form action="/api/logout" method="post">
             <button type="submit" className="rounded bg-gray-200 px-3 py-1 text-sm text-gray-800 hover:bg-gray-300">Sign out</button>
          </form>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <a href="/teacher" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white">Class Attendance</a>
        <a href="/teacher/subject-attendance" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Subject Attendance</a>
        {teacher.isHeadTeacher && <a href="/admin/gate" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Gate Scanner</a>}
        <a href="/teacher/marks" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Enter Grades</a>
        <a href="/teacher/learners" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">My Class Register</a>
        <a href="/teacher/homework" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Homework</a>
        <a href="/teacher/materials" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Materials</a>
        <a href="/teacher/messages" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Inbox & Messages</a>
      </div>

      {(teacher.isHeadTeacher || classLevel) ? <TeacherAttendanceClient learners={learners} existingAttendance={existingAttendance} /> : <p className="rounded border bg-white p-4 text-sm text-gray-600">You do not have a Class Teacher assignment yet. You can record attendance for your allocated subjects using Subject Attendance.</p>}
    </main>
  );
}