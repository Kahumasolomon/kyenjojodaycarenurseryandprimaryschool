"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { CollectorState } from "@/app/admin/collectors/actions";
import type { LearnerProfile } from "@prisma/client";

export default function CollectorForm({ action, learners }: { action: (prev: CollectorState, fd: FormData) => Promise<CollectorState>, learners: LearnerProfile[] }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state?.success, router]);

  return (
    <form action={formAction} className="space-y-4 bg-white p-4 rounded border border-gray-200">
      <h2 className="text-lg font-bold text-primary">Register Authorized Collector</h2>
      
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="block text-sm font-medium">Full Name</label>
          <input name="name" required className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium">Relationship</label>
          <input name="relationship" placeholder="e.g. Mother, Uncle, Driver" className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium">Phone Number</label>
          <input name="phone" className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Link to Learners (Hold Ctrl to select multiple)</label>
        <select name="learnerIds" multiple className="w-full rounded border p-2 text-sm h-32">
          {learners.map(l => (
            <option key={l.id} value={l.id}>{l.firstName} {l.lastName} ({l.admissionNo})</option>
          ))}
        </select>
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="bg-primary text-white px-4 py-2 rounded text-sm font-semibold hover:bg-primary-dark">
        Save Collector
      </button>
    </form>
  );
}