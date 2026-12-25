"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { CollectorState } from "@/app/admin/collectors/actions";
import LearnerMultiSelect from "@/components/admin/LearnerMultiSelect";

type ExistingCollector = {
  id: string;
  name: string;
  relationship: string | null;
  phone: string | null;
  learners: { learnerId: string; learner: { id: string; firstName: string; lastName: string; admissionNo: string; classLevel: string; stream: string | null } }[];
};

export default function CollectorForm({
  action,
  collector,
  onCancel,
}: {
  action: (prev: CollectorState, fd: FormData) => Promise<CollectorState>;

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
          <LearnerMultiSelect name="learnerIds" selectedLearners={collector?.learners.map((link) => link.learner) ?? []} />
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
