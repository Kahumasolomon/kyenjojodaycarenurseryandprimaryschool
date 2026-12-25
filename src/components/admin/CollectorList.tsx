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

        <div className="space-y-2 p-3 sm:hidden">
          {collectors.map(collector => (
            <article key={collector.id} className="rounded-xl border border-gray-200 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="break-words text-sm font-semibold text-gray-900">{collector.name}</h3>
                  <p className="mt-0.5 break-all text-xs text-gray-500">{collector.phone || "No phone number"}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-slate-600">{collector.relationship || "Relationship not set"}</span>
              </div>
              <div className="mt-3 border-t border-gray-100 pt-2">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Authorised for</p>
                <div className="flex flex-wrap gap-1.5">
                  {collector.learners.map(link => (
                    <span key={link.learnerId} className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-700">
                      {link.learner.firstName} {link.learner.lastName}
                    </span>
                  ))}
                  {collector.learners.length === 0 && <span className="text-xs text-gray-400">No learners linked</span>}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-end gap-4 border-t border-gray-100 pt-2">
                <button type="button" onClick={() => setEditingId(collector.id)} className="min-h-11 rounded-lg px-3 text-xs font-semibold text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">Edit</button>
                <ConfirmSubmitButton
                  action={deleteCollectorAction}
                  fields={{ id: collector.id }}
                  title={`Delete ${collector.name}?`}
                  message="This permanently removes this authorised collector and their learner links. It affects every learner listed for this collector. Historical gate records are kept, but this collector will no longer be attached to them. This cannot be automatically undone."
                  confirmLabel="Delete collector"
                  buttonLabel="Delete"
                />
              </div>
            </article>
          ))}
          {collectors.length === 0 && <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">No collectors registered yet.</p>}
        </div>

        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[720px] text-left text-sm">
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
                      <button type="button" onClick={() => setEditingId(collector.id)} className="inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">Edit</button>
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
              {collectors.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No collectors registered yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
