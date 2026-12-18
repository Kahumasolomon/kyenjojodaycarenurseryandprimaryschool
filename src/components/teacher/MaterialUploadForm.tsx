"use client";

import { useEffect } from "react";
import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import type { MaterialState } from "@/app/teacher/materials/actions";

type MaterialOption = { value: string; label: string };

export default function MaterialUploadForm({
  action,
  classes,
  subjects,
  teacherUserId,
}: {
  action: (prev: MaterialState, formData: FormData) => Promise<MaterialState>;
  classes: MaterialOption[];
  subjects: MaterialOption[];
  teacherUserId?: string;
}) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state.success) router.refresh();
  }, [state.success, router]);

  return (
    <form action={formAction} className="space-y-3 rounded-lg border bg-white p-4">
      <h2 className="font-semibold text-primary">Upload a PDF learning material</h2>
      {teacherUserId && <input type="hidden" name="teacherUserId" value={teacherUserId} />}
      <label className="block text-sm font-medium">
        Class
        <select name="classLevel" required defaultValue="" className="mt-1 w-full rounded border p-2">
          <option value="" disabled>Select class</option>
          {classes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Subject (optional for general class notes)
        <select name="subjectId" defaultValue="" className="mt-1 w-full rounded border p-2">
          <option value="">General class material</option>
          {subjects.map((item) => <option key={item.value + item.label} value={item.value}>{item.label}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Title
        <input name="title" required maxLength={120} className="mt-1 w-full rounded border p-2" placeholder="e.g. Fractions worksheet" />
      </label>
      <label className="block text-sm font-medium">
        Description
        <textarea name="description" maxLength={1000} rows={2} className="mt-1 w-full rounded border p-2" placeholder="Briefly describe this material" />
      </label>
      <label className="block text-sm font-medium">
        PDF file (maximum 10MB)
        <input name="file" type="file" accept="application/pdf,.pdf" required className="mt-1 block w-full text-sm" />
      </label>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-green-700">PDF uploaded successfully.</p>}
      <button type="submit" className="w-full rounded bg-primary px-4 py-2 text-sm font-semibold text-white">Upload PDF</button>
    </form>
  );
}
