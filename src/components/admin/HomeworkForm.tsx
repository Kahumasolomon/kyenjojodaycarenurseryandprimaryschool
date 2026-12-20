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
    <form action={formAction} className="space-y-3 rounded border border-gray-200 bg-white p-4">
      <h2 className="font-bold text-primary">Assign New Homework</h2>
      <label className="block text-xs font-medium text-gray-600">Class and subject</label>
      <select name="assignmentKey" defaultValue={initialAssignmentKey || assignments[0]?.value || ""} required className="w-full rounded border p-3 text-sm">
        {assignments.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
      <input name="title" placeholder="Homework Title" required className="w-full rounded border p-2 text-sm" />
      <textarea name="description" placeholder="Instructions..." required rows={3} className="w-full rounded border p-2 text-sm" />
      <div>
        <label className="mb-1 block text-xs text-gray-500">Due Date</label>
        <input name="dueDate" type="date" required className="w-full rounded border p-2 text-sm" />
      </div>
      {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
      <button type="submit" className="w-full rounded bg-primary py-2 text-sm font-semibold text-white">Post Homework</button>
    </form>
  );
}
