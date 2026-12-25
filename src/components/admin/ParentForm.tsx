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
    <form action={formAction} className="space-y-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="parent-name" className="block text-sm font-medium text-gray-700">Parent / Guardian Name</label>
          <input id="parent-name" name="name" required autoComplete="name" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label htmlFor="parent-phone" className="block text-sm font-medium text-gray-700">Phone Number</label>
          <input id="parent-phone" name="phone" type="tel" autoComplete="tel" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label htmlFor="parent-email" className="block text-sm font-medium text-gray-700">Email (Login)</label>
          <input id="parent-email" name="email" type="email" required autoComplete="email" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label htmlFor="parent-password" className="block text-sm font-medium text-gray-700">Temporary Password</label>
          <input id="parent-password" name="password" type="password" required minLength={8} autoComplete="new-password" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
          <p className="mt-1 text-xs text-gray-500">At least 8 characters. Share it privately with the parent.</p>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="parent-relationship" className="block text-sm font-medium text-gray-700">Relationship to Learner</label>
          <input id="parent-relationship" name="relationship" placeholder="e.g. Mother, Father, Guardian" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-gray-800">Link learners to this parent</legend>
        <p className="text-xs text-gray-500">Select at least one learner. You can select more than one child for the same parent account.</p>
        {learners.length === 0 ? (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">There are no learners to link yet. Add learners before creating parent accounts.</p>
        ) : (
          <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-gray-200 p-2">
            {learners.map((learner) => (
              <label key={learner.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-gray-50">
                <input name="learnerIds" type="checkbox" value={learner.id} required={false} className="h-4 w-4 rounded border-gray-300" />
                <span className="min-w-0">
                  <span className="block font-medium text-gray-800">{learner.firstName} {learner.lastName}</span>
                  <span className="block text-xs text-gray-500">Adm: {learner.admissionNo} · {learner.classLevel}{learner.stream ? ` · ${learner.stream}` : ""}</span>
                </span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      {state?.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={learners.length === 0} className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
        Create Parent Account
      </button>
    </form>
  );
}
