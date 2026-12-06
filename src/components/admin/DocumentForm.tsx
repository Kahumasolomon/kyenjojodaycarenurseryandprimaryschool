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
    <form action={formAction} className="space-y-4 bg-white p-4 rounded border border-gray-200">
      <h2 className="text-lg font-bold text-primary">Upload New Document</h2>
      
      <div>
        <label className="block text-sm font-medium">Document Title</label>
        <input name="title" required placeholder="e.g. Term 1 Exam Timetable" className="mt-1 w-full rounded border p-2 text-sm" />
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
        <input name="file" type="file" required className="mt-1 w-full text-sm" />
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="bg-primary text-white px-4 py-2 rounded text-sm font-semibold hover:bg-primary-dark w-full">
        Upload Document
      </button>
    </form>
  );
}