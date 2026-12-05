"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { LearnerState } from "@/app/admin/learners/actions";

export default function LearnerForm({ action }: { action: (prev: LearnerState, fd: FormData) => Promise<LearnerState> }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/learners");
      router.refresh();
    }
  }, [state?.success, router]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium">Admission Number</label>
          <input name="admissionNo" required placeholder="e.g. LC-2024-001" className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Date of Birth</label>
          <input type="date" name="dateOfBirth" className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">First Name</label>
          <input name="firstName" required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Last Name</label>
          <input name="lastName" required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Class Level</label>
          <select name="classLevel" required className="mt-1 w-full rounded border border-gray-300 px-3 py-2">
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
        <div>
          <label className="block text-sm font-medium">Stream (Optional)</label>
          <input name="stream" placeholder="e.g. East, West" className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
      </div>
      
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
        Admit Learner
      </button>
    </form>
  );
}