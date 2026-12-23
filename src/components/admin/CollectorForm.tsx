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
    <form action={formAction} className="space-y-4 rounded border border-gray-200 bg-white p-4">
      {collector && <input type="hidden" name="id" value={collector.id} />}
      <h2 className="text-lg font-bold text-primary">
        {collector ? "Edit Authorised Collector" : "Register Authorised Collector"}
      </h2>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="block text-sm font-medium">Full Name</label>
          <input name="name" required defaultValue={collector?.name ?? ""} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium">Relationship</label>
          <input name="relationship" defaultValue={collector?.relationship ?? ""} placeholder="e.g. Mother, Uncle, Driver" className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium">Phone Number</label>
          <input name="phone" defaultValue={collector?.phone ?? ""} className="mt-1 w-full rounded border p-2 text-sm" />
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">Link to Learners (Hold Ctrl to select multiple)</label>
        <select name="learnerIds" multiple defaultValue={[...selectedLearners]} className="h-32 w-full rounded border p-2 text-sm">
          {learners.map(learner => (
            <option key={learner.id} value={learner.id}>
              {learner.firstName} {learner.lastName} ({learner.admissionNo})
            </option>
          ))}
        </select>
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
          {collector ? "Save Changes" : "Save Collector"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
