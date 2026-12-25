"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { GradingState } from "@/app/admin/grading/actions";

export default function GradingForm({ action }: { action: (prev: GradingState, fd: FormData) => Promise<GradingState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  return (
    <form action={formAction} className="space-y-4 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
      <h2 className="text-lg font-bold text-primary">Add Grading Band</h2>
      <p className="text-xs text-gray-600">Select the class group this band belongs to. Your Admin password is required to save it.</p>
      <div>
        <label htmlFor="grading-class-group" className="block text-sm font-semibold">Applies to</label>
        <select id="grading-class-group" name="classGroup" defaultValue="EARLY_YEARS" className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option value="EARLY_YEARS">Day Care–Top Class</option>
          <option value="PRIMARY">P1–P7</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex-1">
          <label htmlFor="grading-min-score" className="block text-sm font-semibold">Min Score</label>
          <input id="grading-min-score" name="minScore" type="number" min="0" max="100" required placeholder="e.g. 80" className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
        <div className="flex-1">
          <label htmlFor="grading-max-score" className="block text-sm font-semibold">Max Score</label>
          <input id="grading-max-score" name="maxScore" type="number" min="0" max="100" required placeholder="e.g. 100" className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
      </div>
      <div>
        <label htmlFor="grading-grade" className="block text-sm font-semibold">Grade</label>
        <input id="grading-grade" name="grade" required placeholder="e.g. D1 or A" className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
      </div>
      <div>
        <label htmlFor="grading-comment" className="block text-sm font-semibold">Comment (Optional)</label>
        <input id="grading-comment" name="comment" placeholder="e.g. Distinction" className="mt-1 w-full rounded border p-2 text-sm" />
      </div>
      <div>
        <label htmlFor="grading-admin-password" className="block text-sm font-semibold">Admin password</label>
        <input id="grading-admin-password" name="adminPassword" type="password" autoComplete="current-password" required className="mt-1 w-full rounded border p-2 text-sm" />
      </div>
      {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <button type="submit" className="min-h-11 w-full rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
        Save Band
      </button>
    </form>
  );
}
