"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

type SearchResponse = {
  learners: LearnerRow[];
  totalCount: number;
  approvedCount: number;
};

export default function SelfDepartureManager() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [permissionFilter, setPermissionFilter] = useState("ALL");
  const [learners, setLearners] = useState<LearnerRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [approvedCount, setApprovedCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ mode: "departure", permissionFilter: permissionFilter, permission: permissionFilter });
        if (query.trim().length >= 2) params.set("q", query.trim());
        const response = await fetch(`/api/admin/learner-search?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Learner search could not be completed.");
        const data = await response.json() as SearchResponse;
        setLearners(data.learners);
        setTotalCount(data.totalCount);
        setApprovedCount(data.approvedCount);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Learner search could not be completed.");
          setLearners([]);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query, permissionFilter]);

  async function updatePermission(formData: FormData) {
    await updateSelfDeparturePermissionAction(formData);
    router.refresh();
    const learnerId = String(formData.get("learnerId") || "");
    setLearners((current) => current.map((learner) =>
      learner.id === learnerId
        ? { ...learner, canGoHomeAlone: String(formData.get("approved")) === "true" }
        : learner
    ));
    setApprovedCount((count) => count + (String(formData.get("approved")) === "true" ? 1 : -1));
  }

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
            {approvedCount} of {totalCount} approved
          </div>
        </div>
      </div>

      <div className="grid gap-3 border-b border-gray-100 p-4 sm:grid-cols-[minmax(0,1fr)_200px]">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Search learners</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, admission number or class"
            className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">Permission</span>
          <select value={permissionFilter} onChange={(event) => setPermissionFilter(event.target.value)} className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm">
            <option value="ALL">All learners</option>
            <option value="APPROVED">Approved only</option>
            <option value="NOT_APPROVED">Not approved</option>
          </select>
        </label>
      </div>

      <div className="divide-y divide-gray-100">
        {loading && <p className="px-4 py-5 text-sm text-gray-500">Searching learners…</p>}
        {!loading && error && <p role="alert" className="px-4 py-5 text-sm text-red-700">{error}</p>}
        {!loading && !error && query.trim().length < 2 && (
          <p className="px-4 py-5 text-sm text-gray-500">Enter at least 2 characters to find a learner. No full learner list is loaded.</p>
        )}
        {!loading && !error && query.trim().length >= 2 && learners.map((learner) => (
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
              <form action={updatePermission}>
                <input type="hidden" name="learnerId" value={learner.id} />
                <input type="hidden" name="approved" value={learner.canGoHomeAlone ? "false" : "true"} />
                <button
                  type="submit"
                  className={learner.canGoHomeAlone
                    ? "min-h-11 rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    : "min-h-11 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"}
                >
                  {learner.canGoHomeAlone ? "Revoke approval" : "Approve"}
                </button>
              </form>
            </div>
          </div>
        ))}
        {!loading && !error && query.trim().length >= 2 && learners.length === 0 && (
          <div className="px-4 py-10 text-center text-sm text-gray-500">No learners match this search and permission filter.</div>
        )}
        {!loading && query.trim().length >= 2 && learners.length === 30 && (
          <p className="border-t border-gray-100 bg-gray-50 px-4 py-3 text-xs text-gray-600">Showing the first 30 matches. Refine the search to find a specific learner.</p>
        )}
      </div>
      <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 text-xs text-gray-600">
        Only approved learners may be recorded at the gate as going home alone. All other learners must leave with a registered authorised collector.
      </div>
    </section>
  );
}
