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
        <label className="block text-sm font-medium">Applies to</label>
        <select name="classGroup" defaultValue="EARLY_YEARS" className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option value="EARLY_YEARS">Day Care–Top Class</option>
          <option value="PRIMARY">P1–P7</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex-1">
          <label className="block text-sm font-medium">Min Score</label>
          <input name="minScore" type="number" min="0" max="100" required placeholder="e.g. 80" className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div className="flex-1">
          <label className="block text-sm font-medium">Max Score</label>
          <input name="maxScore" type="number" min="0" max="100" required placeholder="e.g. 100" className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium">Grade</label>
        <input name="grade" required placeholder="e.g. D1 or A" className="mt-1 w-full rounded border p-2 text-sm" />
      </div>
      <div>
        <label className="block text-sm font-medium">Comment (Optional)</label>
        <input name="comment" placeholder="e.g. Distinction" className="mt-1 w-full rounded border p-2 text-sm" />
      </div>
      <div>
        <label className="block text-sm font-medium">Admin password</label>
        <input name="adminPassword" type="password" autoComplete="current-password" required className="mt-1 w-full rounded border p-2 text-sm" />
      </div>
      {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <button type="submit" className="min-h-11 w-full rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
        Save Band
      </button>
    </form>
  );
}
