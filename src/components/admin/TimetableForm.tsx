"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { TimetableState } from "@/app/admin/timetable/actions";

type TeacherOptions = Record<string, { subjects: Record<string, string[]> }>;
type SlotValues = { id?: string; classLevel?: string; dayOfWeek?: string; startTime?: string; endTime?: string; subject?: string; teacher?: string | null };

const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function TimetableForm({
  action, subjectOptions, teacherOptions, initial, compact = false,
}: {
  action: (prev: TimetableState, fd: FormData) => Promise<TimetableState>;
  teacherOptions: TeacherOptions;
  subjectOptions: Record<string, string[]>;
  initial?: SlotValues;
  compact?: boolean;
}) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();
  const [classLevel, setClassLevel] = useState(initial?.classLevel || "");
  const [subject, setSubject] = useState(initial?.subject || "");
  const [teacher, setTeacher] = useState(initial?.teacher || "");
  const availableSubjects = useMemo(() => subjectOptions[classLevel] || [], [subjectOptions, classLevel]);
  const availableTeachers = useMemo(() => {
    const assigned = teacherOptions[classLevel];
    if (!assigned) return [];
    return Array.from(new Set(assigned.subjects[subject] || []));
  }, [teacherOptions, classLevel, subject]);

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  useEffect(() => {
    if (subject && !availableSubjects.includes(subject)) setSubject("");
  }, [classLevel, availableSubjects, subject]);

  useEffect(() => {
    if (teacher && !availableTeachers.includes(teacher)) setTeacher("");
  }, [availableTeachers, teacher]);

  return (
    <form action={formAction} className={compact ? "space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4" : "space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"}>
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <div>
        <h2 className="font-bold text-slate-900">{initial?.id ? "Edit lesson" : "Add a lesson"}</h2>
        <p className="mt-1 text-xs text-slate-500">Choose a class first. Subjects are taken from Admin’s class subject allocations.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-slate-600">Class
          <select name="classLevel" required value={classLevel} onChange={e => { setClassLevel(e.target.value); setSubject(""); setTeacher(""); }} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
            <option value="" disabled>Select class</option>
            {classes.map(value => <option key={value} value={value}>{value}</option>)}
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
        <label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Subject
          <select name="subject" required value={subject} onChange={e => { setSubject(e.target.value); setTeacher(""); }} disabled={!classLevel || availableSubjects.length === 0} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400">
            <option value="">{!classLevel ? "Select a class first" : availableSubjects.length ? "Select an allocated subject" : "No subjects allocated to this class"}</option>
            {availableSubjects.map(value => <option key={value} value={value}>{value}</option>)}
          </select>
          <span className="mt-1 block font-normal text-slate-400">Manage class subject allocations in Admin → Class Subjects.</span>
        </label>
        <label className="block text-xs font-semibold text-slate-600 sm:col-span-2">Responsible teacher
          <select name="teacher" value={teacher} onChange={e => setTeacher(e.target.value)} disabled={!classLevel || !subject || availableTeachers.length === 0} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
            <option value="">{!classLevel ? "Select a class first" : !subject ? "Select a subject first" : availableTeachers.length ? "Select an assigned teacher" : "No teacher assigned to this class and subject"}</option>
            {availableTeachers.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
          <span className="mt-1 block font-normal text-slate-400">Only teachers assigned to teach this exact subject in this class are listed.</span>
        </label>
      </div>
      {state?.error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
      {state?.success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Lesson saved successfully.</p>}
      <button type="submit" disabled={!classLevel || !subject || availableSubjects.length === 0} className="min-h-11 w-full rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">
        {initial?.id ? "Save lesson changes" : "Add lesson to timetable"}
      </button>
    </form>
  );
}
