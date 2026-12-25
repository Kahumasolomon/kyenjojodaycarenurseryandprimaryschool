import Link from "next/link";
import { getCurrentUser } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-gray-50">
      {user && (
        <nav className="border-b border-primary/10 bg-primary text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-3 py-3 text-sm sm:gap-4 sm:px-4">
            <Link href="/admin" className="font-semibold">Dashboard</Link>
            <Link href="/admin/learners" className="hover:text-accent-light">Learners</Link>
            <Link href="/admin/parents" className="hover:text-accent-light">Parents</Link> {/* NEW */}
            <Link href="/admin/settings" className="hover:text-accent-light">Settings</Link>
            <Link href="/admin/news" className="hover:text-accent-light">News</Link>
            <Link href="/admin/staff" className="hover:text-accent-light">Staff</Link>
            <Link href="/admin/gallery" className="hover:text-accent-light">Gallery</Link>
            <div className="ml-auto flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
              <span className="max-w-full break-all text-xs text-white/70">{user.email}</span>
              <form action="/admin/logout" method="post">
                <button type="submit" className="min-h-10 rounded border border-white/40 px-3 py-2 text-xs hover:bg-white/10">Sign out</button>
              </form>
            </div>
          </div>
        </nav>
      )}
      <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-4 sm:py-6">{children}</div>
    </div>
  );
}