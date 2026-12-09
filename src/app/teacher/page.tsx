import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { saveAttendanceAction } from "./actions";
import NotificationBell from "@/components/NotificationBell";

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

  // FILTER: ONLY ACTIVE LEARNERS
  const learners = await prisma.learnerProfile.findMany({
    where: { 
      classLevel: teacher.assignedClass,
      status: "ACTIVE", // <--- ADDED THIS
      ...(teacher.assignedStream ? { stream: teacher.assignedStream } : {})
    },
    orderBy: { firstName: "asc" }
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const existingAttendance = await prisma.attendance.findMany({
    where: { date: today, teacherId: teacher.id }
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

      <div className="rounded-lg border border-primary/20 bg-white shadow-sm overflow-hidden">
        <div className="bg-primary/5 px-4 py-3 border-b border-primary/10">
          <h2 className="font-semibold text-primary">Daily Attendance</h2>
        </div>
        
        <form action={saveAttendanceAction} className="p-4">
          {learners.length === 0 ? (
            <p className="text-sm text-gray-500">No active learners found in your assigned class.</p>
          ) : (
            <table className="w-full text-left text-sm mb-4">
              <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                <tr>
                  <th className="px-3 py-2">Adm No</th>
                  <th className="px-3 py-2">Learner Name</th>
                  <th className="px-3 py-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {learners.map((learner) => {
                  const record = existingAttendance.find(a => a.learnerId === learner.id);
                  const currentStatus = record ? record.status : "PRESENT";

                  return (
                    <tr key={learner.id}>
                      <td className="px-3 py-3 text-gray-600">{learner.admissionNo}</td>
                      <td className="px-3 py-3 font-medium">
                        {learner.firstName} {learner.lastName}
                        {learner.medicalAlert && <span className="ml-2 text-red-500 font-bold" title={learner.medicalAlert}>⚠️</span>}
                      </td>
                      <td className="px-3 py-3 text-center space-x-2">
                        <input type="hidden" name="learnerIds" value={learner.id} />
                        
                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <input type="radio" name={`status_${learner.id}`} value="PRESENT" defaultChecked={currentStatus === "PRESENT"} className="text-primary" />
                          <span>Present</span>
                        </label>
                        
                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <input type="radio" name={`status_${learner.id}`} value="ABSENT" defaultChecked={currentStatus === "ABSENT"} className="text-red-500" />
                          <span>Absent</span>
                        </label>

                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <input type="radio" name={`status_${learner.id}`} value="LATE" defaultChecked={currentStatus === "LATE"} className="text-yellow-500" />
                          <span>Late</span>
                        </label>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {learners.length > 0 && (
            <button type="submit" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
              Save Attendance
            </button>
          )}
        </form>
      </div>
    </main>
  );
}