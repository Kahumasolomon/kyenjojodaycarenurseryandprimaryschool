"use client";

import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep diagnostic details in the browser console, not in the user-facing UI.
    console.error("Application route error:", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-xl items-center justify-center px-4 py-12">
      <section
        role="alert"
        aria-labelledby="app-error-title"
        className="w-full rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm sm:p-8"
      >
        <div
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-xl font-bold text-rose-700"
        >
          !
        </div>
        <h1 id="app-error-title" className="mt-4 text-xl font-bold tracking-tight text-slate-900">
          This page could not be loaded
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Something went wrong while opening this page. You can try again without losing your place.
        </p>
        {error.digest && (
          <p className="mt-3 text-xs text-slate-400">
            Reference: <span className="font-mono">{error.digest}</span>
          </p>
        )}
        <button
          type="button"
          onClick={() => reset()}
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
