"use client";

import Link from "next/link";
import { useFormState } from "react-dom";
import type { TeacherState } from "@/app/admin/teachers/actions";
import PasswordInput from "@/components/shared/PasswordInput";
import LocationFields from "@/components/shared/LocationFields";

type Props = {
  action: (prev: TeacherState, fd: FormData) => Promise<TeacherState>;
  initial?: {
    id?: string;
    name: string;
    email: string;
    assignedClass: string;
    assignedStream: string;
    isHeadTeacher: boolean;
    country?: string | null; region?: string | null; district?: string | null; county?: string | null; subcounty?: string | null; parish?: string | null; village?: string | null;
  };
};

const classes = [
  "Daycare", "Baby Class", "Middle Class", "Top Class",
  "P1", "P2", "P3", "P4", "P5", "P6", "P7",
];

const fieldClass =
  "mt-1 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 shadow-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export default function TeacherForm({ action, initial }: Props) {
  const [state, formAction] = useFormState(action, {
    error: null,
    success: false,
    message: "",
  });

  return (
    <div className="w-full min-w-0 max-w-3xl space-y-4">
      {state?.success && (
        <div role="status" aria-live="polite" className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
          <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold">✓</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Saved successfully</p>
            <p className="mt-1 break-words text-sm">{state.message || "Teacher account changes have been saved."}</p>
            <Link href="/admin/teachers" className="mt-3 inline-flex rounded-lg bg-white px-3 py-2 text-sm font-semibold text-emerald-900 underline underline-offset-2">
              Return to teacher accounts
            </Link>
          </div>
        </div>
      )}

      {state?.error && (
        <div role="alert" aria-live="assertive" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-semibold">Could not save teacher account</p>
          <p className="mt-1 break-words">{state.error}</p>
        </div>
      )}

      <form action={formAction} className="min-w-0 space-y-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        {initial?.id && <input type="hidden" name="id" value={initial.id} />}

        <div>
          <h2 className="text-base font-semibold text-gray-900">Teacher details</h2>
          <p className="mt-1 text-sm text-gray-600">Enter the teacher's name and login email. Use an email address that the teacher can access.</p>
        </div>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <label htmlFor="teacher-name" className="min-w-0 text-sm font-medium text-gray-700">
            Teacher name
            <input id="teacher-name" name="name" defaultValue={initial?.name} required maxLength={120} autoComplete="name" className={fieldClass} />
          </label>

          <label htmlFor="teacher-email" className="min-w-0 text-sm font-medium text-gray-700">
            Email address (login)
            <input id="teacher-email" name="email" type="email" defaultValue={initial?.email} required maxLength={254} autoComplete="email" className={fieldClass} />
          </label>

          <label htmlFor="teacher-password" className="min-w-0 text-sm font-medium text-gray-700 sm:col-span-2">
            {initial?.id ? "Set a new password (optional)" : "Initial password"}
            <PasswordInput
              id="teacher-password"
              name="password"
              required={!initial?.id}
              minLength={8}
              autoComplete="new-password"
              className={fieldClass}
              aria-describedby="teacher-password-help"
            />
            <span id="teacher-password-help" className="mt-1 block text-xs font-normal text-gray-500">
              {initial?.id ? "Leave blank to keep the current password. A new password must be at least 8 characters." : "Use at least 8 characters. Share the initial password securely with the teacher."}
            </span>
          </label>
        </div>

        <div className="border-t border-gray-100 pt-4"><h2 className="text-base font-semibold text-gray-900">Home location (optional)</h2><LocationFields idPrefix="teacher-location" initialValue={{country: initial?.country || "Uganda", region: initial?.region || "", district: initial?.district || "", county: initial?.county || "", subcounty: initial?.subcounty || "", parish: initial?.parish || "", village: initial?.village || ""}} /></div>
        <div className="border-t border-gray-100 pt-4">
          <h2 className="text-base font-semibold text-gray-900">School responsibilities</h2>
          <p className="mt-1 text-sm text-gray-600">These are the teacher's default profile details. You can manage class-teacher and subject assignments separately.</p>
        </div>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <label htmlFor="teacher-class" className="min-w-0 text-sm font-medium text-gray-700">
            Default class (optional)
            <select id="teacher-class" name="assignedClass" defaultValue={initial?.assignedClass || ""} className={fieldClass}>
              <option value="">No default class</option>
              {classes.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>

          <label htmlFor="teacher-stream" className="min-w-0 text-sm font-medium text-gray-700">
            Default stream (optional)
            <input id="teacher-stream" name="assignedStream" defaultValue={initial?.assignedStream || ""} maxLength={80} placeholder="e.g. East or West" className={fieldClass} />
          </label>
        </div>

        <label className="flex min-w-0 items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
          <input
            type="checkbox"
            name="isHeadTeacher"
            value="true"
            defaultChecked={initial?.isHeadTeacher || false}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-gray-900">Head Teacher</span>
            <span className="mt-0.5 block text-xs leading-5 text-gray-600">Enables the head-teacher designation and its associated school-wide permissions.</span>
          </span>
        </label>

        <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
          <Link href="/admin/teachers" className="inline-flex w-full items-center justify-center rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 sm:w-auto">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={Boolean(state?.success)}
            className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {initial?.id ? "Save teacher changes" : "Create teacher account"}
          </button>
        </div>
      </form>
    </div>
  );
}
