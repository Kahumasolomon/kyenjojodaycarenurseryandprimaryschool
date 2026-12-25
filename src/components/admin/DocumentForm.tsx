"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { DocumentState } from "@/app/admin/documents/actions";

export default function DocumentForm({ action }: { action: (prev: DocumentState, fd: FormData) => Promise<DocumentState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  return (
    <form action={formAction} className="w-full min-w-0 space-y-4 rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
      <h2 className="text-lg font-bold text-primary">Upload New Document</h2>
      
      <div>
        <label className="block text-sm font-medium">Document Title</label>
        <input name="title" required placeholder="e.g. Term 1 Exam Timetable" className="mt-1 min-h-11 w-full min-w-0 rounded-lg border p-2 text-sm" />
      </div>
      
      <div>
        <label className="block text-sm font-medium">Description (Optional)</label>
        <input name="description" className="mt-1 w-full rounded border p-2 text-sm" />
      </div>

      <div>
        <label className="block text-sm font-medium">Who can see this?</label>
        <select name="audience" className="mt-1 w-full rounded border p-2 text-sm">
          <option value="PUBLIC">Public (Anyone on the website)</option>
          <option value="PARENT">Parents Only</option>
          <option value="TEACHER">Teachers Only</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium">File (Max 10MB)</label>
        <input name="file" type="file" required className="mt-2 min-h-11 w-full min-w-0 text-sm file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2" />
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
        Upload Document
      </button>
    </form>
  );
}