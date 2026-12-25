"use client";

import { useMemo, useState } from "react";
import { updateSelfDeparturePermissionAction } from "@/app/admin/collectors/actions";

type LearnerRow = {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  admissionNo: string;
  classLevel: string;
  stream: string | null;
  canGoHomeAlone: boolean;
};

export default function SelfDepartureManager({ learners }: { learners: LearnerRow[] }) {
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [permissionFilter, setPermissionFilter] = useState("ALL");

  const classes = useMemo(
    () => Array.from(new Set(learners.map((learner) => learner.classLevel))).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
    ),
    [learners]
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return learners
      .filter((learner) => {
        const fullName = [learner.firstName, learner.middleName, learner.lastName].filter(Boolean).join(" ").toLowerCase();
        const matchesSearch = !term || fullName.includes(term) || learner.admissionNo.toLowerCase().includes(term);
        const matchesClass = classFilter === "ALL" || learner.classLevel === classFilter;
        const matchesPermission = permissionFilter === "ALL" ||
          (permissionFilter === "APPROVED" ? learner.canGoHomeAlone : !learner.canGoHomeAlone);
        return matchesSearch && matchesClass && matchesPermission;
      })
      .sort((a, b) =>
        a.classLevel.localeCompare(b.classLevel, undefined, { numeric: true, sensitivity: "base" }) ||
        a.firstName.localeCompare(b.firstName) ||
        a.lastName.localeCompare(b.lastName)
      );
  }, [learners, query, classFilter, permissionFilter]);

  const approvedCount = learners.filter((learner) => learner.canGoHomeAlone).length;

  return (
    <section className="overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
      <div className="border-b border-emerald-100 bg-emerald-50 px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-emerald-950">Permission to Go Home Alone</h2>
            <p className="mt-1 text-sm text-emerald-900/80">
              Approve each learner only after the school has confirmed permission from their parent or guardian.
            </p>
          </div>
          <div className="mt-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-emerald-900 sm:mt-0">
            {approvedCount} of {learners.length} approved
          </div>
        </div>
      </div>

      <div className="grid gap-3 border-b border-gray-100 p-4 sm:grid-cols-[minmax(0,1fr)_180px_180px]">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search learners</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name or admission number"
            className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Class</span>
          <select value={classFilter} onChange={(event) => setClassFilter(event.target.value)} className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100">
            <option value="ALL">All classes</option>
            {classes.map((className) => <option key={className} value={className}>{className}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Permission</span>
          <select value={permissionFilter} onChange={(event) => setPermissionFilter(event.target.value)} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm">
            <option value="ALL">All learners</option>
            <option value="APPROVED">Approved only</option>
            <option value="NOT_APPROVED">Not approved</option>
          </select>
        </label>
      </div>

      <div className="divide-y divide-gray-100">
        {filtered.map((learner) => (
          <div key={learner.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="min-w-0">
              <div className="font-semibold text-gray-900">
                {[learner.firstName, learner.middleName, learner.lastName].filter(Boolean).join(" ")}
              </div>
              <div className="mt-0.5 text-xs text-gray-500">
                {learner.classLevel}{learner.stream ? ` • ${learner.stream}` : ""} <span className="px-1">·</span> {learner.admissionNo}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className={learner.canGoHomeAlone
                ? "rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                : "rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800"}>
                {learner.canGoHomeAlone ? "Approved" : "Not approved"}
              </span>
              <form action={updateSelfDeparturePermissionAction}>
                <input type="hidden" name="learnerId" value={learner.id} />
                <input type="hidden" name="approved" value={learner.canGoHomeAlone ? "false" : "true"} />
                <button
                  type="submit"
                  className={learner.canGoHomeAlone
                    ? "min-h-11 rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                    : "min-h-11 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"}
                >
                  {learner.canGoHomeAlone ? "Revoke approval" : "Approve"}
                </button>
              </form>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="px-4 py-10 text-center text-sm text-gray-500">
            No learners match these filters.
          </div>
        )}
      </div>
      <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 text-xs text-gray-600">
        Only approved learners may be recorded at the gate as going home alone. All other learners must leave with a registered authorised collector.
      </div>
    </section>
  );
}
