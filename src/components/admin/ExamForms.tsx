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
    <form action={formAction} className="space-y-3 bg-white p-4 rounded border border-gray-200">
      <h2 className="font-bold text-primary">Add Subject to Master List</h2>
      <input name="name" placeholder="Subject Name (e.g. Mathematics)" required className="w-full rounded border p-2 text-sm" />
      <input name="code" placeholder="Code (e.g. MTH) - Optional" className="w-full rounded border p-2 text-sm" />
      {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
      <button type="submit" className="w-full bg-primary text-white rounded py-2 text-sm font-semibold hover:bg-primary-dark transition">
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
    <form action={formAction} className="space-y-3 bg-white p-4 rounded border border-gray-200 mt-4">
      <h2 className="font-bold text-primary">Create Exam</h2>
      <input name="name" placeholder="Exam Name (e.g. Midterm)" required className="w-full rounded border p-2 text-sm" />
      <input name="term" placeholder="Term (e.g. Term 1)" required className="w-full rounded border p-2 text-sm" />
      <input name="year" type="number" placeholder="Year (e.g. 2024)" required className="w-full rounded border p-2 text-sm" />
      {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
      <button type="submit" className="w-full bg-accent text-primary-dark rounded py-2 text-sm font-semibold hover:bg-accent-light transition">
        Create Exam
      </button>
    </form>
  );
}