"use client";

import { useEffect, useState } from "react";

export type LearnerOption = {
  id: string; firstName: string; lastName: string; admissionNo: string;
  classLevel: string; stream?: string | null;
};

export default function LearnerMultiSelect({ selectedLearners = [], name = "learnerIds" }: {
  selectedLearners?: LearnerOption[]; name?: string;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LearnerOption[]>([]);
  const [selected, setSelected] = useState<Map<string, LearnerOption>>(
    () => new Map(selectedLearners.map((learner) => [learner.id, learner]))
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) { setResults([]); setLoading(false); setError(""); return; }
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true); setError("");
      try {
        const response = await fetch(`/api/admin/learner-search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) throw new Error("Search could not be completed.");
        const data = await response.json() as { learners: LearnerOption[] };
        setResults(data.learners);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Search could not be completed.");
          setResults([]);
        }
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 250);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [query]);

  function toggleLearner(learner: LearnerOption, checked: boolean) {
    setSelected((current) => {
      const next = new Map(current);
      if (checked) next.set(learner.id, learner); else next.delete(learner.id);
      return next;
    });
  }
  const selectedList = Array.from(selected.values());

  return (
    <div className="space-y-3">
      <label className="block text-xs font-semibold text-gray-700" htmlFor="learner-picker-search">
        Search learners by name, admission number, class or stream
      </label>
      <input id="learner-picker-search" type="search" value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Type at least 2 letters or an admission number" autoComplete="off"
        className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm" />
      <p className="text-xs text-gray-500">{selected.size} learner(s) selected. Selections stay saved while you search for more learners.</p>
      {selectedList.length > 0 && (
        <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
          <p className="text-xs font-semibold text-gray-700">Selected learners</p>
          <div className="flex flex-wrap gap-2">
            {selectedList.map((learner) => (
              <span key={learner.id} className="inline-flex max-w-full items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs text-gray-800">
                <span className="min-w-0 truncate">{learner.firstName} {learner.lastName} · {learner.admissionNo}</span>
                <button type="button" onClick={() => toggleLearner(learner, false)}
                  aria-label={`Remove ${learner.firstName} ${learner.lastName}`}
                  className="font-bold text-gray-500 hover:text-red-600">×</button>
              </span>
            ))}
          </div>
        </div>
      )}
      {selectedList.map((learner) => <input key={learner.id} type="hidden" name={name} value={learner.id} />)}
      <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-gray-200 p-2" aria-live="polite">
        {query.trim().length < 2 ? <p className="p-3 text-sm text-gray-500">Start typing to search the learner register.</p>
          : loading ? <p className="p-3 text-sm text-gray-500">Searching learners…</p>
          : error ? <p role="alert" className="p-3 text-sm text-red-700">{error}</p>
          : results.length === 0 ? <p className="p-3 text-sm text-gray-500">No learners match that search. Try another name or admission number.</p>
          : <>
              <p className="px-2 py-1 text-xs text-gray-500">Showing up to 30 matches</p>
              {results.map((learner) => (
                <label key={learner.id} className="flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-gray-50">
                  <input type="checkbox" checked={selected.has(learner.id)}
                    onChange={(event) => toggleLearner(learner, event.target.checked)}
                    className="h-4 w-4 shrink-0 rounded border-gray-300" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-gray-800">{learner.firstName} {learner.lastName}</span>
                    <span className="block text-xs text-gray-500">Adm: {learner.admissionNo} · {learner.classLevel}{learner.stream ? ` · ${learner.stream}` : ""}</span>
                  </span>
                  {selected.has(learner.id) && <span className="ml-auto text-xs font-semibold text-primary">Selected</span>}
                </label>
              ))}
            </>}
      </div>
    </div>
  );
}
