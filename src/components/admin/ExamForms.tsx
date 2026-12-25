"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ExamState } from "@/app/admin/exams/actions";

// Form for adding a new Subject to the Master List
export function SubjectForm({ action }: { action: (prev: ExamState, fd: FormData) => Promise<ExamState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  return (
    <form action={formAction} className="w-full min-w-0 space-y-3 rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
      <h2 className="font-bold text-primary">Add Subject to Master List</h2>
      <input name="name" placeholder="Subject Name (e.g. Mathematics)" required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
      <input name="code" placeholder="Code (e.g. MTH) - Optional" className="w-full rounded border p-2 text-sm" />
      {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
      <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
        Add Subject
      </button>
    </form>
  );
}

// Form for creating a new Exam
export function ExamForm({ action }: { action: (prev: ExamState, fd: FormData) => Promise<ExamState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  return (
    <form action={formAction} className="mt-4 w-full min-w-0 space-y-3 rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
      <h2 className="font-bold text-primary">Create Exam</h2>
      <input name="name" placeholder="Exam Name (e.g. Midterm)" required className="w-full rounded border p-2 text-sm" />
      <input name="term" placeholder="Term (e.g. Term 1)" required className="w-full rounded border p-2 text-sm" />
      <input name="year" type="number" placeholder="Year (e.g. 2024)" required className="w-full rounded border p-2 text-sm" />
      {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
      <button type="submit" className="min-h-11 w-full rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-primary-dark transition hover:bg-accent-light focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
        Create Exam
      </button>
    </form>
  );
}