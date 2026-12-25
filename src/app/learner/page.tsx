import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";
import LearningMaterials from "@/components/parent/LearningMaterials";
import NotificationBell from "@/components/NotificationBell";
import { school } from "@/lib/content";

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
    <main className="mx-auto max-w-4xl px-3 py-5 sm:px-4 sm:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary p-3 text-white shadow-md sm:mb-7 sm:p-4">
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-serif text-xl font-bold sm:text-2xl">Welcome, {learner.firstName}</h1>
          <p className="text-xs text-white/80">Adm No: {learner.admissionNo} | Class: {learner.classLevel} {learner.stream}</p>
          <p className="mt-1 text-[10px] font-medium text-white/75">{school.motto}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <Link href="/messages" aria-label="Open messages" className="inline-flex min-h-10 items-center rounded-xl bg-white/20 px-3 py-2 text-xs font-semibold text-white hover:bg-white/30 sm:text-sm">Messages</Link>
          <div className="bg-white rounded-full p-1">
            <NotificationBell />
          </div>
          <form action="/api/logout" method="post">
             <button type="submit" className="inline-flex min-h-10 items-center rounded-xl bg-white/20 px-3 py-2 text-xs font-semibold hover:bg-white/30 sm:text-sm">Sign out</button>
          </form>
        </div>
      </div>

      <div className="grid gap-3 sm:gap-5 md:grid-cols-2">
        
        {/* GRADES */}
        <details className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden"><span><span className="block text-base font-semibold text-gray-900">My Grades</span><span className="mt-0.5 block text-xs text-gray-500">{learner.marks.length} recorded results</span></span><span aria-hidden="true" className="text-slate-400">⌄</span></summary>
          <div className="mt-3 border-t pt-3">
          {learner.marks.length === 0 ? <p className="text-sm text-gray-500">No grades published yet.</p> : (
            <div className="space-y-2">
              {learner.marks.map(mark => (
                <div key={mark.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded bg-gray-50 p-2 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium">{mark.subject.name}</p>
                    <p className="text-[10px] text-gray-500">{mark.exam.name}</p>
                  </div>
                  <span className="shrink-0 font-bold tabular-nums text-primary">{mark.score}/100</span>
                </div>
              ))}
            </div>
          )}
          </div>
        </details>

        {/* TIMETABLE */}
        <details className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden"><span><span className="block text-base font-semibold text-gray-900">My Timetable</span><span className="mt-0.5 block text-xs text-gray-500">{timetable.length} scheduled lessons</span></span><span aria-hidden="true" className="text-slate-400">⌄</span></summary>
          <div className="mt-3 border-t pt-3">
          {timetable.length === 0 ? <p className="text-sm text-gray-500">No timetable published.</p> : (
            <div className="space-y-2">
              {timetable.map(slot => (
                <div key={slot.id} className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded bg-gray-50 p-2 text-xs">
                  <span className="font-medium">{slot.dayOfWeek}</span>
                  <span>{slot.startTime}</span>
                  <span className="min-w-0 break-words text-right font-semibold text-primary">{slot.subject}</span>
                </div>
              ))}
            </div>
          )}
          </div>
        </details>

        {/* HOMEWORK */}
        <details className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4 md:col-span-2">
          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden"><span><span className="block text-base font-semibold text-gray-900">Latest Homework</span><span className="mt-0.5 block text-xs text-gray-500">{homeworks.length} assignments</span></span><span aria-hidden="true" className="text-slate-400">⌄</span></summary>
          <div className="mt-3 border-t pt-3">
          {homeworks.length === 0 ? <p className="text-sm text-gray-500">No homework assigned.</p> : (
            <div className="grid sm:grid-cols-2 gap-3">
              {homeworks.map(hw => (
                <div key={hw.id} className="bg-gray-50 p-3 rounded text-xs border border-gray-100">
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-2 mb-1">
                    <span className="min-w-0 flex-1 break-words font-bold text-primary">{hw.title}</span>
                    <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-primary">{hw.subject}</span>
                  </div>
                  <p className="mb-2 break-words text-gray-600">{hw.description}</p>
                  <p className="text-[10px] text-red-600 font-semibold">Due: {hw.dueDate.toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
          </div>
        </details>

        {/* LEARNING MATERIALS */}
        <div className="md:col-span-2">
          <LearningMaterials classLevel={learner.classLevel} />
        </div>

      </div>
    </main>
  );
}