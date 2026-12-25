"use client";

import { FormEvent, useState, useTransition } from "react";
import { updateMarkAsAdminAction, type ExamState } from "@/app/admin/exams/actions";

export default function AdminMarkEditor({ markId, score }: { markId: string; score: number }) {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setFeedback(null);
    setError(null);
    startTransition(async () => {
      try {
        const result: ExamState = await updateMarkAsAdminAction(data);
        if (result.success) setFeedback("Saved and approved.");
        else setError(result.error || "Could not save this mark.");
      } catch {
        setError("Could not save this mark. Please try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="markId" value={markId} />
      <input name="score" type="number" min="0" max="100" step="1" defaultValue={score} required aria-label="Mark out of 100" className="min-h-11 w-24 rounded-lg border border-slate-300 px-2 text-center text-sm font-semibold" />
      <button disabled={pending} className="min-h-11 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white disabled:opacity-50">{pending ? "Saving..." : "Save"}</button>
      {feedback && <span role="status" className="text-xs text-emerald-700">{feedback}</span>}
      {error && <span role="alert" className="text-xs text-red-700">{error}</span>}
    </form>
  );
}
