"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { CollectorState } from "@/app/admin/collectors/actions";
import type { LearnerProfile } from "@prisma/client";

type ExistingCollector = {
  id: string;
  name: string;
  relationship: string | null;
  phone: string | null;
  learners: { learnerId: string }[];
};

export default function CollectorForm({
  action,
  learners,
  collector,
  onCancel,
}: {
  action: (prev: CollectorState, fd: FormData) => Promise<CollectorState>;
  learners: LearnerProfile[];
  collector?: ExistingCollector;
  onCancel?: () => void;
}) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.refresh();
      onCancel?.();
    }
  }, [state?.success, router, onCancel]);

  const selectedLearners = new Set(collector?.learners.map(link => link.learnerId) ?? []);

  return (
    <form action={formAction} className="space-y-4 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
      {collector && <input type="hidden" name="id" value={collector.id} />}
      <h2 className="text-lg font-bold text-primary">
        {collector ? "Edit Authorised Collector" : "Register Authorised Collector"}
      </h2>

      <div className="grid min-w-0 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="collector-full-name" className="block text-sm font-semibold">Full Name</label>
          <input id="collector-full-name" name="name" required defaultValue={collector?.name ?? ""} className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="collector-relationship" className="block text-sm font-semibold">Relationship</label>
          <input id="collector-relationship" name="relationship" defaultValue={collector?.relationship ?? ""} placeholder="e.g. Mother, Uncle, Driver" className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="collector-phone" className="block text-sm font-semibold">Phone Number</label>
          <input id="collector-phone" name="phone" defaultValue={collector?.phone ?? ""} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
      </div>

      <div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-gray-800">Link to learners</legend>
          <p className="text-xs text-gray-500">Select every learner this person is authorised to collect. You can select more than one.</p>
          <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-gray-200 p-2">
            {learners.map(learner => (
              <label key={learner.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-gray-50">
                <input name="learnerIds" type="checkbox" value={learner.id} defaultChecked={selectedLearners.has(learner.id)} className="h-4 w-4 shrink-0 rounded border-gray-300" />
                <span className="min-w-0"><span className="block font-medium text-gray-800">{learner.firstName} {learner.lastName}</span><span className="block text-xs text-gray-500">{learner.admissionNo} · {learner.classLevel}{learner.stream ? ` · ${learner.stream}` : ""}</span></span>
              </label>
            ))}
            {learners.length === 0 && <p className="p-3 text-sm text-gray-500">No learners are available to link.</p>}
          </div>
        </fieldset>
      </div>

      {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
          {collector ? "Save Changes" : "Save Collector"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="min-h-11 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
