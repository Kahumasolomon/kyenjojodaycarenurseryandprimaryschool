"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { TimetableState } from "@/app/admin/timetable/actions";

type TeacherOption = { id: string; name: string };
type SlotValues = { id?: string; classLevel?: string; dayOfWeek?: string; startTime?: string; endTime?: string; subject?: string; teacher?: string | null };

const classes = ["Baby", "Middle", "Top", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function TimetableForm({
  action, teachers, initial, compact = false,
}: {
  action: (prev: TimetableState, fd: FormData) => Promise<TimetableState>;
  teachers: TeacherOption[];
  initial?: SlotValues;
  compact?: boolean;
}) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  return (
    <form action={formAction} className={compact ? "space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4" : "space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"}>
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <div>
        <h2 className="font-bold text-slate-900">{initial?.id ? "Edit lesson" : "Add a lesson"}</h2>
        <p className="mt-1 text-xs text-slate-500">Set the class, subject, lesson time and responsible teacher.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-slate-600">Class
          <select name="classLevel" required defaultValue={initial?.classLevel || ""} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
            <option value="" disabled>Select class</option>
            {classes.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-600">Day
          <select name="dayOfWeek" required defaultValue={initial?.dayOfWeek || "Monday"} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
            {days.map(value => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-600">Starts
          <input name="startTime" type="time" required defaultValue={initial?.startTime || ""} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
        </label>
        <label className="block text-xs font-semibold text-slate-600">Ends
          <input name="endTime" type="time" required defaultValue={initial?.endTime || ""} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
        </label>
        <label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Subject / lesson
          <input name="subject" required maxLength={80} defaultValue={initial?.subject || ""} placeholder="e.g. Mathematics" className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
        </label>
        <label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Responsible teacher
          <select name="teacher" defaultValue={initial?.teacher || ""} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
            <option value="">Not assigned yet</option>
            {teachers.map(teacher => <option key={teacher.id} value={teacher.name}>{teacher.name}</option>)}
          </select>
          <span className="mt-1 block font-normal text-slate-400">Choose an existing teacher account so the lesson appears in their teaching overview.</span>
        </label>
      </div>
      {state?.error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
      {state?.success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Lesson saved successfully.</p>}
      <button type="submit" className="min-h-11 w-full rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">
        {initial?.id ? "Save lesson changes" : "Add lesson to timetable"}
      </button>
    </form>
  );
}
