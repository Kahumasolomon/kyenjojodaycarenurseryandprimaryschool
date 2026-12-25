import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import Link from "next/link";
import TeacherNavigation from "./TeacherNavigation";
import NotificationBell from "@/components/NotificationBell";
import TeacherBackButton from "@/components/teacher/TeacherBackButton";
import { prisma } from "@/lib/db";
import { school } from "@/lib/content";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER") redirect("/messages");
  const teacher = user.role === "TEACHER" ? await prisma.teacherProfile.findUnique({ where: { userId: user.id }, select: { isHeadTeacher: true, classTeacherAssignment: { select: { id: true } } } }) : null;
  const canAccessProgressions = !!teacher?.isHeadTeacher || !!teacher?.classTeacherAssignment;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="teacher-shell-header sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex min-h-[72px] max-w-7xl items-center gap-3 px-3 py-3 sm:px-5 lg:px-8">
          <TeacherNavigation canAccessProgressions={canAccessProgressions} />
          <Link href="/teacher" className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-base font-bold text-white sm:h-10 sm:w-10">T</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">Teacher workspace</span>
              <span className="block truncate text-xs text-slate-500">{user?.name || "Staff workspace"}</span>
              <span className="block truncate text-[10px] font-medium text-indigo-600">{school.motto}</span>
            </span>
          </Link>
          {user ? (
            <>
              <NotificationBell />
              <form action="/api/logout" method="post">
                <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-rose-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2 sm:px-4">Sign out</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:px-4">Sign in</Link>
          )}
        </div>
      </header>
      <TeacherBackButton />
      <main className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-5 sm:py-7 lg:ml-64 lg:w-[calc(100%-16rem)] lg:max-w-none lg:px-8">
        {children}
      </main>
    </div>
  );
}
