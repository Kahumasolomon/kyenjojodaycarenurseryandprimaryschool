"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { HomeworkState } from "@/app/teacher/homework/actions";

type AssignmentOption = { value: string; label: string };

export default function HomeworkForm({ action, assignments, initialAssignmentKey }: {
  action: (prev: HomeworkState, fd: FormData) => Promise<HomeworkState>;
  assignments: AssignmentOption[];
  initialAssignmentKey?: string;
}) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  if (assignments.length === 0) {
    return <div className="rounded border bg-white p-4 text-sm text-gray-600">No class/subject assignments are available for homework. Ask the Admin to assign a subject or class responsibility.</div>;
  }

  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
      <h2 className="font-bold text-primary">Assign New Homework</h2>
      <div className="space-y-1">
        <label htmlFor="homework-assignment" className="block text-xs font-semibold text-gray-600">Class and subject</label>
        <select id="homework-assignment" name="assignmentKey" defaultValue={initialAssignmentKey || assignments[0]?.value || ""} required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100">
          {assignments.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor="homework-title" className="block text-xs font-semibold text-gray-600">Homework title</label>
        <input id="homework-title" name="title" placeholder="Enter a short title" required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
      </div>
      <div className="space-y-1">
        <label htmlFor="homework-description" className="block text-xs font-semibold text-gray-600">Instructions</label>
        <textarea id="homework-description" name="description" placeholder="Explain what learners should do…" required rows={3} className="min-h-24 w-full min-w-0 resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
      </div>
      <div className="space-y-1">
        <label htmlFor="homework-due-date" className="block text-xs font-semibold text-gray-600">Due date</label>
        <input id="homework-due-date" name="dueDate" type="date" required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
      </div>
      {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.success && <p role="status" aria-live="polite" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">Homework posted successfully.</p>}
      <button type="submit" className="min-h-12 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2">Post Homework</button>
    </form>
  );
}
