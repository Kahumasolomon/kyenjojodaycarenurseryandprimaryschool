"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { TimetableState } from "@/app/admin/timetable/actions";

export default function TimetableForm({ action }: { action: (prev: TimetableState, fd: FormData) => Promise<TimetableState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  return (
    <form action={formAction} className="space-y-3 bg-white p-4 rounded border border-gray-200">
      <h2 className="font-bold text-primary">Add Timetable Slot</h2>
      <select name="classLevel" required className="w-full rounded border p-2 text-sm">
        <option value="">Select Class...</option>
        <option value="P1">P1</option>
        <option value="P2">P2</option>
        <option value="P3">P3</option>
        <option value="P4">P4</option>
        <option value="P5">P5</option>
        <option value="P6">P6</option>
        <option value="P7">P7</option>
      </select>
      <select name="dayOfWeek" required className="w-full rounded border p-2 text-sm">
        <option value="">Select Day...</option>
        <option value="Monday">Monday</option>
        <option value="Tuesday">Tuesday</option>
        <option value="Wednesday">Wednesday</option>
        <option value="Thursday">Thursday</option>
        <option value="Friday">Friday</option>
      </select>
      <div className="flex gap-2">
        <input name="startTime" placeholder="Start (e.g. 08:00 AM)" required className="w-1/2 rounded border p-2 text-sm" />
        <input name="endTime" placeholder="End (e.g. 09:00 AM)" required className="w-1/2 rounded border p-2 text-sm" />
      </div>
      <input name="subject" placeholder="Subject (e.g. Mathematics)" required className="w-full rounded border p-2 text-sm" />
      <input name="teacher" placeholder="Teacher Name (Optional)" className="w-full rounded border p-2 text-sm" />
      {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
      <button type="submit" className="w-full bg-primary text-white rounded py-2 text-sm font-semibold">Save Slot</button>
    </form>
  );
}