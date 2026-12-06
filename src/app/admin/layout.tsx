import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import NotificationBell from "@/components/NotificationBell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-gray-50">
      {user && (
        <nav className="border-b border-primary/10 bg-primary text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-3 text-sm">
            <Link href="/admin" className="font-semibold">Dashboard</Link>
            <Link href="/admin/gate" className="text-accent font-bold hover:text-white">GATE SCANNER</Link>
            <Link href="/admin/messages" className="hover:text-accent-light font-bold">INBOX</Link>
            <Link href="/admin/users" className="hover:text-accent-light font-bold">USERS</Link>
            <Link href="/admin/learners" className="hover:text-accent-light">Learners</Link>
            <Link href="/admin/parents" className="hover:text-accent-light">Parents</Link>
            <Link href="/admin/teachers" className="hover:text-accent-light">Teachers</Link>
            <Link href="/admin/collectors" className="hover:text-accent-light">Collectors</Link>
            <Link href="/admin/finance" className="hover:text-accent-light">Finance</Link>
            <Link href="/admin/exams" className="hover:text-accent-light">Exams</Link>
            <Link href="/admin/grading" className="hover:text-accent-light">Grading</Link>
            <Link href="/admin/timetable" className="hover:text-accent-light">Timetable</Link>
            <Link href="/reports" className="hover:text-accent-light">Reports</Link>
            <Link href="/admin/documents" className="hover:text-accent-light">Documents</Link>
            <Link href="/admin/community" className="hover:text-accent-light">PTA & Prefects</Link>
            <Link href="/admin/audit" className="hover:text-accent-light text-red-200">Audit Log</Link>
            <Link href="/admin/settings" className="hover:text-accent-light">Settings</Link>
            <Link href="/admin/news" className="hover:text-accent-light">News</Link>
            <Link href="/admin/staff" className="hover:text-accent-light">Staff</Link>
            <Link href="/admin/gallery" className="hover:text-accent-light">Gallery</Link>
            
            <div className="ml-auto flex items-center gap-3">
              <div className="bg-white rounded-full p-1">
                <NotificationBell />
              </div>
              <span className="text-xs text-white/70">{user.email}</span>
              <form action="/admin/logout" method="post">
                <button type="submit" className="rounded border border-white/40 px-2 py-1 text-xs hover:bg-white/10">Sign out</button>
              </form>
            </div>
          </div>
        </nav>
      )}
      <div className="mx-auto max-w-7xl px-4 py-6">{children}</div>
    </div>
  );
}