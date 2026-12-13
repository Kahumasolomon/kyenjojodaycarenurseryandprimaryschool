"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { TeacherState } from "@/app/admin/teachers/actions";

type Props = {
  action: (prev: TeacherState, fd: FormData) => Promise<TeacherState>;
  initial?: {
    id?: string;
    name: string;
    email: string;
    assignedClass: string;
    assignedStream: string;
    isHeadTeacher: boolean;
  };
};

export default function TeacherForm({ action, initial }: Props) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/teachers");
      router.refresh();
    }
  }, [state?.success, router]);

  return (
    <form action={formAction} className="space-y-4">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium">Teacher Name</label>
          <input name="name" defaultValue={initial?.name} required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Email (Login)</label>
          <input name="email" type="email" defaultValue={initial?.email} required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Password {initial?.id && "(Leave blank to keep current)"}</label>
          <input name="password" type="password" required={!initial?.id} minLength={8} className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Assigned Class (Optional)</label>
          <select name="assignedClass" defaultValue={initial?.assignedClass || ""} className="mt-1 w-full rounded border border-gray-300 px-3 py-2">
            <option value="">Select Class...</option>
            <option value="Daycare">Daycare</option>
            <option value="Baby Class">Baby Class</option>
            <option value="Middle Class">Middle Class</option>
            <option value="Top Class">Top Class</option>
            <option value="P1">P1</option>
            <option value="P2">P2</option>
            <option value="P3">P3</option>
            <option value="P4">P4</option>
            <option value="P5">P5</option>
            <option value="P6">P6</option>
            <option value="P7">P7</option>
          </select>
        </div>
        <div className="sm:col-span-2 flex items-center gap-2 rounded border p-3">
          <input type="checkbox" name="isHeadTeacher" value="true" defaultChecked={initial?.isHeadTeacher || false} />
          <label className="text-sm font-medium">Head Teacher — school-wide oversight and gate access</label>
        </div>
        <div>
          <label className="block text-sm font-medium">Assigned Stream (Optional)</label>
          <input name="assignedStream" defaultValue={initial?.assignedStream || ""} placeholder="e.g. East, West" className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
      </div>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
        {initial?.id ? "Save Changes" : "Create Teacher Account"}
      </button>
    </form>
  );
}