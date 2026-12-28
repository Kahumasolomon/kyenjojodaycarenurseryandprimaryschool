"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { clearEligibleOldAuditLogsAction } from "./actions";

type Feedback = { ok: boolean; message: string; clearedCount?: number };

export function AuditLogControls({
  initialQuery,
  initialFrom,
  initialTo,
}: {
  initialQuery: string;
  initialFrom: string;
  initialTo: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [reviewCleanup, setReviewCleanup] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const value = query.trim();
      if (value) params.set("q", value);
      else params.delete("q");
      if (from) params.set("from", from);
      else params.delete("from");
      if (to) params.set("to", to);
      else params.delete("to");
      const next = params.toString();
      const current = searchParams.toString();
      if (next !== current) router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query, from, to, pathname, router, searchParams]);

  function runCleanup() {
    const formData = new FormData();
    formData.set("confirmation", "CLEAR_OLD_AUDIT_LOGS");
    setReviewCleanup(false);
    setFeedback(null);
    startTransition(async () => {
      const result = await clearEligibleOldAuditLogsAction(formData);
      setFeedback({ ok: result.ok, message: result.message, clearedCount: result.clearedCount });
      if (result.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <section className="rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
        <label htmlFor="audit-search" className="mb-1 block text-xs font-semibold text-gray-700">Search activity</label>
        <input
          id="audit-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by action or recorded detail…"
          autoComplete="off"
          className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label htmlFor="audit-from" className="mb-1 block text-xs font-semibold text-gray-700">From date</label>
            <input id="audit-from" type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="audit-to" className="mb-1 block text-xs font-semibold text-gray-700">To date</label>
            <input id="audit-to" type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm" />
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-gray-500">Choose dates to view activity for a day or date range. Times are shown in Uganda time.</p>
          {(from || to) && <button type="button" onClick={() => { setFrom(""); setTo(""); }} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-slate-50">Clear dates</button>}
        </div>
      </section>

      {feedback && (
        <div role={feedback.ok ? "status" : "alert"} aria-live="polite" className={`flex w-full min-w-0 items-start gap-3 rounded-xl border p-3 sm:p-4 ${feedback.ok ? "border-green-200 bg-green-50 text-green-900" : "border-red-200 bg-red-50 text-red-900"}`}>
          <span aria-hidden="true" className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-bold ${feedback.ok ? "bg-green-100" : "bg-red-100"}`}>{feedback.ok ? "✓" : "!"}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{feedback.ok ? "Cleanup complete" : "Cleanup not completed"}</p>
            <p className="mt-0.5 break-words text-sm leading-5">{feedback.message}</p>
          </div>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss notification" className="min-h-8 min-w-8 shrink-0 rounded-lg text-lg leading-none opacity-70 hover:bg-black/5 hover:opacity-100">×</button>
        </div>
      )}

      <details className="rounded-xl border border-gray-200 bg-white">
        <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-gray-800">
          <span className="mr-2 text-amber-700">›</span> Clear eligible old audit entries
          <span className="mt-1 block text-xs font-normal text-gray-500">Optional · Admin only · Entries older than two years</span>
        </summary>
        <div className="border-t border-gray-100 px-4 py-3">
          <p className="text-xs leading-5 text-gray-600">
            This cleanup is separate from the date filters above. It only clears eligible entries older than two years. Security, account, permission, finance, learner, marks, attendance, gate and progression records are protected.
          </p>
          {!reviewCleanup ? (
            <button type="button" onClick={() => { setFeedback(null); setReviewCleanup(true); }} disabled={pending} className="mt-3 min-h-11 w-full rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50 sm:w-auto">
              Review old-log cleanup
            </button>
          ) : (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 sm:p-4">
              <p className="text-sm font-semibold text-amber-950">Please review before continuing</p>
              <p className="mt-1 text-sm leading-5 text-amber-900">This permanently clears eligible audit entries older than two years. Protected accountability records will remain. This cannot be undone.</p>
              <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setReviewCleanup(false)} disabled={pending} className="min-h-10 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700">Cancel</button>
                <button type="button" onClick={runCleanup} disabled={pending} className="min-h-10 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Clearing…" : "Confirm and clear eligible logs"}</button>
              </div>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
