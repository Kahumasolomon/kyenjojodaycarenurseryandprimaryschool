"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { clearEligibleOldAuditLogsAction } from "./actions";

type Feedback = { ok: boolean; message: string; clearedCount?: number };

export function AuditLogControls() {
  const [reviewCleanup, setReviewCleanup] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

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
            This cleanup is separate from downloading the audit log. It only clears eligible entries older than two years. Security, account, permission, finance, learner, marks, attendance, gate and progression records are protected.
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
