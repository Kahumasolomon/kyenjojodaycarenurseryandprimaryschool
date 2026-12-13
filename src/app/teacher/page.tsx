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
      {(teacher.isHeadTeacher || classLevel) ? <TeacherAttendanceClient learners={learners} existingAttendance={existingAttendance} /> : <p className="rounded border bg-white p-4 text-sm text-gray-600">You do not have a Class Teacher assignment yet. You can record attendance for your allocated subjects using Subject Attendance.</p>}
    </main>
  );
}