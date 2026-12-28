"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { clearEligibleOldAuditLogsAction } from "./actions";

export function AuditLogControls({ initialQuery }: { initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [confirmation, setConfirmation] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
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
      const next = params.toString();
      const current = searchParams.toString();
      if (next !== current) router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query, pathname, router, searchParams]);

  function submitCleanup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmation !== "CLEAR_OLD_AUDIT_LOGS") {
      setFeedback({ ok: false, message: "Type the confirmation phrase exactly as shown." });
      return;
    }
    const accepted = window.confirm(
      "Clear eligible audit entries older than two years? Essential security, account, finance, learner, marks, attendance, gate and progression records will be retained. This action cannot be undone."
    );
    if (!accepted) return;

    const formData = new FormData();
    formData.set("confirmation", confirmation);
    setFeedback(null);
    startTransition(async () => {
      const result = await clearEligibleOldAuditLogsAction(formData);
      setFeedback({ ok: result.ok, message: result.message });
      if (result.ok) setConfirmation("");
    });
  }

  return (
    <div className="space-y-3">
      <section className="rounded-xl border border-gray-200 bg-white p-3">
        <label htmlFor="audit-search" className="mb-1 block text-xs font-semibold text-gray-700">Search activity</label>
        <input
          id="audit-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Start typing an action or detail…"
          autoComplete="off"
          className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        <p className="mt-1.5 text-xs text-gray-500">Results update automatically as you type.</p>
      </section>

      <details className="rounded-xl border border-gray-200 bg-white">
        <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-gray-800">
          <span className="mr-2 text-amber-700">›</span> Clear eligible old audit entries
          <span className="mt-1 block text-xs font-normal text-gray-500">Optional · Admin only · Entries older than two years</span>
        </summary>
        <div className="border-t border-gray-100 px-4 py-3">
          <p className="text-xs leading-5 text-gray-600">
            Only old entries outside protected accountability categories are eligible. Security, account, permission, finance, learner, marks, attendance, gate and progression records are excluded.
          </p>
          <form onSubmit={submitCleanup} className="mt-3 space-y-2">
            <label htmlFor="audit-cleanup-confirm" className="block text-xs font-semibold text-gray-700">
              Type <span className="font-mono">CLEAR_OLD_AUDIT_LOGS</span> to continue
            </label>
            <input
              id="audit-cleanup-confirm"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
              className="min-h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
              placeholder="Enter confirmation phrase"
            />
            <button
              type="submit"
              disabled={pending || confirmation !== "CLEAR_OLD_AUDIT_LOGS"}
              className="min-h-10 w-full rounded-lg bg-red-700 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {pending ? "Clearing…" : "Review and clear eligible entries"}
            </button>
          </form>
          {feedback && (
            <p role="status" aria-live="polite" className={`mt-3 rounded-lg px-3 py-2 text-sm ${feedback.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
              {feedback.message}
            </p>
          )}
        </div>
      </details>
    </div>
  );
}
