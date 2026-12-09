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
  });

  if (!teacher || !teacher.assignedClass) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-2xl font-bold text-primary">Teacher Portal</h1>
        <p className="mt-4 text-red-600">You have not been assigned to a class yet. Please contact the Admin.</p>
      </main>
    );
  }

  const learners = await prisma.learnerProfile.findMany({
    where: { 
      classLevel: teacher.assignedClass,
      status: "ACTIVE",
      ...(teacher.assignedStream ? { stream: teacher.assignedStream } : {})
    },
    orderBy: { firstName: "asc" }
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const existingAttendanceData = await prisma.attendance.findMany({
    where: { date: today, teacherId: teacher.id }
  });

  // Convert to a simple dictionary for the Client Component
  const existingAttendance: Record<string, string> = {};
  existingAttendanceData.forEach(a => {
    existingAttendance[a.learnerId] = a.status;
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Welcome, {user.name}</h1>
          <p className="text-sm text-gray-600">Class: {teacher.assignedClass} {teacher.assignedStream}</p>
        </div>
        <div className="flex items-center gap-4">
          <NotificationBell />
          <form action="/api/logout" method="post">
             <button type="submit" className="rounded bg-gray-200 px-3 py-1 text-sm text-gray-800 hover:bg-gray-300">Sign out</button>
          </form>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <a href="/teacher" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white">Attendance</a>
        <a href="/teacher/marks" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Enter Grades</a>
        <a href="/teacher/homework" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Homework</a>
        <a href="/teacher/materials" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Materials</a>
        <a href="/teacher/messages" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Inbox & Messages</a>
      </div>

      <TeacherAttendanceClient learners={learners} existingAttendance={existingAttendance} />
    </main>
  );
}