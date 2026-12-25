"use client";

import { useRouter } from "next/navigation";

export default function TeacherBackButton() {
  const router = useRouter();

  return (
    <div className="mx-auto w-full max-w-7xl px-3 pt-3 sm:px-5 lg:ml-64 lg:w-[calc(100%-16rem)] lg:max-w-none lg:px-8">
      <button
        type="button"
        onClick={() => {
          if (window.history.length > 1) router.back();
          else router.push("/teacher/learners");
        }}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        aria-label="Go back to the previous teacher page"
      >
        <span aria-hidden="true" className="text-lg leading-none">←</span>
        Back
      </button>
    </div>
  );
}
