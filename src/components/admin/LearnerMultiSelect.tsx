"use client";

import { useMemo, useState } from "react";

type LearnerOption = {
  id: string;
  firstName: string;
  lastName: string;
  admissionNo: string;
  classLevel: string;
  stream?: string | null;
};

export default function LearnerMultiSelect({
  learners,
  selectedIds = [],
  name = "learnerIds",
}: {
  learners: LearnerOption[];
  selectedIds?: string[];
  name?: string;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set(selectedIds));
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return learners.slice(0, 50);
    return learners.filter((learner) =>
      [learner.firstName, learner.lastName, learner.admissionNo, learner.classLevel, learner.stream || ""]
        .some((value) => value.toLocaleLowerCase().includes(term))
    ).slice(0, 50);
  }, [learners, query]);

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-gray-700" htmlFor="learner-picker-search">Search learners by name, admission number or class</label>
      <input id="learner-picker-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Start typing a learner name or admission number" className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm" />
      <p className="text-xs text-gray-500">{selected.size} selected · Showing {filtered.length} matching learners (maximum 50 at a time). Selected learners remain selected when you search.</p>
      {Array.from(selected).map((id) => <input key={id} type="hidden" name={name} value={id} />)}
      <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-gray-200 p-2">
        {filtered.map((learner) => (
          <label key={learner.id} className="flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-gray-50">
            <input type="checkbox" value={learner.id} checked={selected.has(learner.id)} onChange={(event) => setSelected((current) => { const next = new Set(current); if (event.target.checked) next.add(learner.id); else next.delete(learner.id); return next; })} className="h-4 w-4 shrink-0 rounded border-gray-300" />
            <span className="min-w-0"><span className="block truncate font-medium text-gray-800">{learner.firstName} {learner.lastName}</span><span className="block text-xs text-gray-500">Adm: {learner.admissionNo} · {learner.classLevel}{learner.stream ? ` · ${learner.stream}` : ""}</span></span>
          </label>
        ))}
        {filtered.length === 0 && <p className="p-3 text-sm text-gray-500">No learners match that search. Try another name or admission number.</p>}
      </div>
    </div>
  );
}
