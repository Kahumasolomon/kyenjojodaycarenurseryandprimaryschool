"use client";

import { useState } from "react";
import type { LearnerProfile } from "@prisma/client";
import CollectorForm from "@/components/admin/CollectorForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import {
  deleteCollectorAction,
  updateCollectorAction,
} from "@/app/admin/collectors/actions";

type CollectorRow = {
  id: string;
  name: string;
  relationship: string | null;
  phone: string | null;
  learners: {
    learnerId: string;
    learner: Pick<LearnerProfile, "id" | "firstName" | "lastName">;
  }[];
};

export default function CollectorList({
  collectors,
  learners,
}: {
  collectors: CollectorRow[];
  learners: LearnerProfile[];
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingCollector = collectors.find(collector => collector.id === editingId);

  return (
    <section className="space-y-4">
      {editingCollector && (
        <CollectorForm
          key={editingCollector.id}
          action={updateCollectorAction}
          learners={learners}
          collector={editingCollector}
          onCancel={() => setEditingId(null)}
        />
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
          <h2 className="font-semibold">Registered Authorised Collectors</h2>
          <span className="text-xs text-gray-500">{collectors.length} registered</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Name and Contact</th>
                <th className="px-4 py-3">Relationship</th>
                <th className="px-4 py-3">Authorised for</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {collectors.map(collector => (
                <tr key={collector.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-primary">{collector.name}</div>
                    <div className="text-xs text-gray-500">{collector.phone || "No phone number"}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{collector.relationship || "-"}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {collector.learners.map(link => (
                        <span key={link.learnerId} className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                          {link.learner.firstName} {link.learner.lastName}
                        </span>
                      ))}
                      {collector.learners.length === 0 && <span className="text-xs text-gray-400">No learners linked</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingId(collector.id)}
                        className="text-xs font-semibold text-primary underline underline-offset-2"
                      >
                        Edit
                      </button>
                      <ConfirmSubmitButton
                        action={deleteCollectorAction}
                        fields={{ id: collector.id }}
                        title={`Delete ${collector.name}?`}
                        message="This permanently removes this authorised collector and their learner links. It affects every learner listed for this collector. Historical gate records are kept, but this collector will no longer be attached to them. This cannot be automatically undone."
                        confirmLabel="Delete collector"
                        buttonLabel="Delete"
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {collectors.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No collectors registered yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
