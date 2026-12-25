"use client";

import { usePathname, useRouter } from "next/navigation";

export default function AdminBackButton() {
  const pathname = usePathname();
  const router = useRouter();

  if (!pathname || pathname === "/admin") return null;

  return (
    <div className="mb-4">
      <button
        type="button"
        onClick={() => {
          if (window.history.length > 1) router.back();
          else router.push("/admin");
        }}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        aria-label="Go back to the previous admin page"
      >
        <span aria-hidden="true" className="text-lg leading-none">←</span>
        Back
      </button>
    </div>
  );
}
