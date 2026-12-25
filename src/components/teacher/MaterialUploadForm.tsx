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
    <form action={formAction} className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
      <h2 className="font-semibold text-primary">Upload a PDF learning material</h2>
      {teacherUserId && <input type="hidden" name="teacherUserId" value={teacherUserId} />}
      <div className="space-y-1">
        <label htmlFor="material-class" className="block text-sm font-semibold">Class</label>
        <select id="material-class" name="classLevel" required defaultValue="" className="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100">
          <option value="" disabled>Select class</option>
          {classes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor="material-subject" className="block text-sm font-semibold">Subject <span className="font-normal text-slate-500">(optional for general class notes)</span></label>
        <select id="material-subject" name="subjectId" defaultValue="" className="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100">
          <option value="">General class material</option>
          {subjects.map((item) => <option key={item.value + item.label} value={item.value}>{item.label}</option>)}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor="material-title" className="block text-sm font-semibold">Title</label>
        <input id="material-title" name="title" required maxLength={120} className="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" placeholder="e.g. Fractions worksheet" />
      </div>
      <div className="space-y-1">
        <label htmlFor="material-description" className="block text-sm font-semibold">Description</label>
        <textarea id="material-description" name="description" maxLength={1000} rows={2} className="min-h-20 w-full min-w-0 resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" placeholder="Briefly describe this material" />
      </div>
      <div className="space-y-1">
        <label htmlFor="material-file" className="block text-sm font-semibold">PDF file <span className="font-normal text-slate-500">(maximum 10MB)</span></label>
        <input id="material-file" name="file" type="file" accept="application/pdf,.pdf" required className="block min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2" />
      </div>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-green-700">PDF uploaded successfully.</p>}
      <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">Upload PDF</button>
    </form>
  );
}
