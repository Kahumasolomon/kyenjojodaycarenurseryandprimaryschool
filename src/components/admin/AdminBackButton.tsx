"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export default function AdminBackButton() {
  const pathname = usePathname();
  const router = useRouter();

  if (!pathname || pathname === "/admin") return null;

  // Give report-card workflows predictable destinations even when a page was
  // opened directly or in a new browser tab with no useful history.
  const destination = pathname.startsWith("/reports/")
    ? "/reports"
    : pathname === "/reports"
      ? "/admin"
      : "/admin";

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => router.push(destination)}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        aria-label={destination === "/reports" ? "Back to report cards learner list" : "Back to admin dashboard"}
      >
        <span aria-hidden="true" className="text-lg leading-none">←</span>
        {destination === "/reports" ? "Back to learner list" : "Back to Admin dashboard"}
      </button>
      {pathname.startsWith("/reports/") && (
        <Link href="/admin" className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50">
          Admin dashboard
        </Link>
      )}
    </div>
  );
}
