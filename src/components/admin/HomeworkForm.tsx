"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { HomeworkState } from "@/app/teacher/homework/actions";

export default function HomeworkForm({ action }: { action: (prev: HomeworkState, fd: FormData) => Promise<HomeworkState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  return (
    <form action={formAction} className="space-y-3 bg-white p-4 rounded border border-gray-200">
      <h2 className="font-bold text-primary">Assign New Homework</h2>
      <input name="subject" placeholder="Subject (e.g. Mathematics)" required className="w-full rounded border p-2 text-sm" />
      <input name="title" placeholder="Homework Title" required className="w-full rounded border p-2 text-sm" />
      <textarea name="description" placeholder="Instructions..." required rows={3} className="w-full rounded border p-2 text-sm" />
      <div>
        <label className="block text-xs text-gray-500 mb-1">Due Date</label>
        <input name="dueDate" type="date" required className="w-full rounded border p-2 text-sm" />
      </div>
      {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
      <button type="submit" className="w-full bg-primary text-white rounded py-2 text-sm font-semibold">Post Homework</button>
    </form>
  );
}