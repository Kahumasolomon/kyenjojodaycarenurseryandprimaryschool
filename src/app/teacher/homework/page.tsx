import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import HomeworkForm from "@/components/admin/HomeworkForm";
import { createHomeworkAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TeacherHomeworkPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") redirect("/login");

  const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id } });
  if (!teacher) return <div>Profile error.</div>;

  const homeworks = await prisma.homework.findMany({
    where: { teacherId: teacher.id },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6 flex gap-4">
        <a href="/teacher" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Attendance</a>
        <a href="/teacher/marks" className="rounded bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300">Enter Grades</a>
        <a href="/teacher/homework" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white">Homework</a>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <HomeworkForm action={createHomeworkAction} />
        </div>
        <div className="space-y-4">
          <h2 className="font-bold text-primary">Recent Assignments</h2>
          {homeworks.map(hw => (
            <div key={hw.id} className="bg-white p-4 rounded border">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-semibold text-primary">{hw.title}</h3>
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">{hw.subject}</span>
              </div>
              <p className="text-sm text-gray-700 mb-2">{hw.description}</p>
              <p className="text-xs text-red-600 font-medium">Due: {hw.dueDate.toLocaleDateString()}</p>
            </div>
          ))}
          {homeworks.length === 0 && <p className="text-sm text-gray-500">No homework posted yet.</p>}
        </div>
      </div>
    </div>
  );
}