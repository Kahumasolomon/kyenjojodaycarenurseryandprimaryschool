"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ParentState } from "@/app/admin/parents/actions";
import type { LearnerProfile } from "@prisma/client";

export default function ParentForm({ action, learners }: { action: (prev: ParentState, fd: FormData) => Promise<ParentState>, learners: LearnerProfile[] }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/parents");
      router.refresh();
    }
  }, [state?.success, router]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium">Parent / Guardian Name</label>
          <input name="name" required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Phone Number</label>
          <input name="phone" className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Email (Login)</label>
          <input name="email" type="email" required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Password</label>
          <input name="password" type="text" required minLength={8} className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium">Relationship to Learner</label>
          <input name="relationship" placeholder="e.g. Father, Mother, Uncle" className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Link to Learners (Hold Ctrl/Cmd to select multiple)</label>
        <select name="learnerIds" multiple className="w-full rounded border border-gray-300 px-3 py-2 text-sm h-32">
          {learners.map((l) => (
            <option key={l.id} value={l.id}>
              {l.firstName} {l.lastName} (Adm: {l.admissionNo} - {l.classLevel})
            </option>
          ))}
        </select>
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
        Create Parent Account
      </button>
    </form>
  );
}