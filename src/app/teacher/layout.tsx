import { getCurrentUser } from "@/lib/session";
import Link from "next/link";

const links = [
  { href: "/teacher", label: "Dashboard" },
  { href: "/teacher/learners", label: "Class register" },
  { href: "/teacher/subject-attendance", label: "Subject attendance" },
  { href: "/teacher/marks", label: "Grades" },
  { href: "/teacher/homework", label: "Homework" },
  { href: "/teacher/materials", label: "Learning materials" },
  { href: "/teacher/messages", label: "Messages" },
];

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-3 py-3 sm:px-5 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <Link href="/teacher" className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white shadow-sm">T</span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">Teacher Portal</span>
                <span className="block truncate text-xs text-slate-500">{user?.name || "Staff workspace"}</span>
              </span>
            </Link>
            <form action="/api/logout" method="post">
              <button type="submit" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">
                <span aria-hidden="true">↪</span>
                <span>Sign out</span>
              </button>
            </form>
          </div>
          <nav aria-label="Teacher navigation" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="shrink-0 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:text-sm">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-5 sm:py-7 lg:px-8">
        {children}
      </main>
    </div>
  );
}
