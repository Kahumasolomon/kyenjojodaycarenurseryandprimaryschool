"use client";

import { useEffect } from "react";
import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import type { TeacherLearnerState } from "@/app/teacher/learners/actions";

export default function TeacherLearnerForm({
  action,
  classes,
  initialData,
  assignedStream,
  isEdit = false,
}: {
  action: (prev: TeacherLearnerState, formData: FormData) => Promise<TeacherLearnerState>;
  classes: { value: string; label: string }[];
  initialData?: { id?: string; admissionNo?: string; firstName?: string; middleName?: string | null; lastName?: string; classLevel?: string; stream?: string | null };
  assignedStream?: string | null;
  isEdit?: boolean;
}) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state.success) {
      router.push("/teacher/learners");
      router.refresh();
    }
  }, [state.success, router]);

  return (
    <form action={formAction} className="max-w-2xl space-y-4 rounded-lg border bg-white p-5">
      {isEdit && <input type="hidden" name="id" value={initialData?.id || ""} />}
      <div>
        <label className="block text-sm font-medium">Admission number</label>
        <input name="admissionNo" required disabled={isEdit} defaultValue={initialData?.admissionNo || ""} className="mt-1 w-full rounded border p-2 disabled:bg-gray-100" />
      </div>
      {!isEdit && (
        <label className="block text-sm font-medium">
          Class
          <select name="classLevel" required defaultValue={classes.length === 1 ? classes[0].value : ""} className="mt-1 w-full rounded border p-2">
            {classes.length !== 1 && <option value="" disabled>Select class</option>}
            {classes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
      )}
      {isEdit && <p className="text-sm text-gray-600">Class: {initialData?.classLevel} {initialData?.stream || ""} · Admission number cannot be changed here.</p>}
      {!isEdit && (
        <div>
          <label className="block text-sm font-medium">Stream (optional)</label>
          <input name="stream" defaultValue={assignedStream || ""} readOnly={!!assignedStream} className="mt-1 w-full rounded border p-2 read-only:bg-gray-100" />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">First name
          <input name="firstName" required maxLength={80} defaultValue={initialData?.firstName || ""} className="mt-1 w-full rounded border p-2" />
        </label>
        <label className="block text-sm font-medium">Middle name
          <input name="middleName" maxLength={80} defaultValue={initialData?.middleName || ""} className="mt-1 w-full rounded border p-2" />
        </label>
        <label className="block text-sm font-medium">Last name
          <input name="lastName" required maxLength={80} defaultValue={initialData?.lastName || ""} className="mt-1 w-full rounded border p-2" />
        </label>
      </div>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white">{isEdit ? "Save learner details" : "Add learner to class"}</button>
        <a href="/teacher/learners" className="rounded border px-4 py-2 text-sm">Cancel</a>
      </div>
    </form>
  );
}
