import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import LearningMaterials from "@/components/parent/LearningMaterials";
import NotificationBell from "@/components/NotificationBell";

export const dynamic = "force-dynamic";

export default async function LearnerDashboard() {
  const user = await getCurrentUser();
  if (!user || user.role !== "LEARNER") redirect("/login");

  const learner = await prisma.learnerProfile.findUnique({
    where: { userId: user.id },
    include: {
      marks: { include: { subject: true, exam: true } },
    },
  });

  if (!learner) {
    return <div className="p-10 text-center text-red-600 font-bold">No learner profile linked to this account.</div>;
  }

  const timetable = await prisma.timetable.findMany({ 
    where: { classLevel: learner.classLevel }, 
    orderBy: { startTime: "asc" } 
  });

  const homeworks = await prisma.homework.findMany({ 
    where: { classLevel: learner.classLevel }, 
    orderBy: { createdAt: "desc" } 
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex justify-between items-center mb-8 bg-primary text-white p-4 rounded-lg shadow-md">
        <div>
          <h1 className="font-serif text-2xl font-bold">Welcome, {learner.firstName}</h1>
          <p className="text-xs text-white/80">Adm No: {learner.admissionNo} | Class: {learner.classLevel} {learner.stream}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-white rounded-full p-1">
            <NotificationBell />
          </div>
          <form action="/api/logout" method="post">
             <button type="submit" className="rounded bg-white/20 px-3 py-1 text-sm font-semibold hover:bg-white/30">Sign out</button>
          </form>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        
        {/* GRADES */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-3 border-b pb-2 text-lg">My Grades</h2>
          {learner.marks.length === 0 ? <p className="text-sm text-gray-500">No grades published yet.</p> : (
            <div className="space-y-2">
              {learner.marks.map(mark => (
                <div key={mark.id} className="flex justify-between items-center bg-gray-50 p-2 rounded text-sm">
                  <div>
                    <p className="font-medium">{mark.subject.name}</p>
                    <p className="text-[10px] text-gray-500">{mark.exam.name}</p>
                  </div>
                  <span className="font-bold text-primary">{mark.score}/100</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* TIMETABLE */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-3 border-b pb-2 text-lg">My Timetable</h2>
          {timetable.length === 0 ? <p className="text-sm text-gray-500">No timetable published.</p> : (
            <div className="space-y-2">
              {timetable.map(slot => (
                <div key={slot.id} className="flex justify-between bg-gray-50 p-2 rounded text-xs">
                  <span className="font-medium">{slot.dayOfWeek}</span>
                  <span>{slot.startTime}</span>
                  <span className="font-semibold text-primary">{slot.subject}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* HOMEWORK */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm md:col-span-2">
          <h2 className="font-semibold text-gray-800 mb-3 border-b pb-2 text-lg">Latest Homework</h2>
          {homeworks.length === 0 ? <p className="text-sm text-gray-500">No homework assigned.</p> : (
            <div className="grid sm:grid-cols-2 gap-3">
              {homeworks.map(hw => (
                <div key={hw.id} className="bg-gray-50 p-3 rounded text-xs border border-gray-100">
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-bold text-primary">{hw.title}</span>
                    <span className="bg-primary/10 text-primary px-1.5 py-0.5 rounded">{hw.subject}</span>
                  </div>
                  <p className="text-gray-600 mb-2">{hw.description}</p>
                  <p className="text-[10px] text-red-600 font-semibold">Due: {hw.dueDate.toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* LEARNING MATERIALS */}
        <div className="md:col-span-2">
          <LearningMaterials classLevel={learner.classLevel} />
        </div>

      </div>
    </main>
  );
}