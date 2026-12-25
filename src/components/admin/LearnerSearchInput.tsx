"use client";

import { useState } from "react";

export default function LearnerSearchInput({
  learners,
  selectedId,
  onSelect,
  placeholder = "Search by name or Adm No...",
}: {
  learners: any[];
  selectedId: string;
  onSelect: (id: string) => void;
  placeholder?: string;
}) {
  const [search, setSearch] = useState("");

  const filtered = learners.filter((learner) =>
    learner.firstName.toLowerCase().includes(search.toLowerCase()) ||
    learner.lastName.toLowerCase().includes(search.toLowerCase()) ||
    learner.admissionNo.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 10);

  const selectedLearner = learners.find((learner) => learner.id === selectedId);

  return (
    <div className="relative w-full">
      <input
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={Boolean(search && !selectedId)}
        aria-controls="learner-search-results"
        value={selectedId
          ? (selectedLearner ? `${selectedLearner.firstName} ${selectedLearner.lastName} (${selectedLearner.admissionNo})` : search)
          : search}
        onChange={(event) => {
          setSearch(event.target.value);
          onSelect("");
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setSearch("");
        }}
        placeholder={placeholder}
        className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
      />
      {search && !selectedId && (
        <div
          id="learner-search-results"
          role="listbox"
          aria-label="Matching learners"
          className="absolute z-[110] mt-1 max-h-60 w-full overflow-y-auto overscroll-contain rounded-xl border border-gray-200 bg-white shadow-xl"
        >
          {filtered.map((learner) => (
            <button
              key={learner.id}
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => {
                onSelect(learner.id);
                setSearch("");
              }}
              className="flex min-h-14 w-full items-center gap-3 border-b border-gray-100 px-3 py-2.5 text-left text-sm transition last:border-0 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-primary"
            >
              {learner.photoUrl ? (
                <img src={learner.photoUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
              ) : (
                <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gray-100 text-xs font-semibold text-gray-500">
                  {learner.firstName?.[0]}{learner.lastName?.[0]}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block break-words font-bold text-gray-900">{learner.firstName} {learner.lastName}</span>
                <span className="mt-0.5 block text-xs text-gray-500">{learner.admissionNo} · {learner.classLevel}</span>
              </span>
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="p-3 text-sm text-gray-500" role="status">No learners found.</p>
          )}
        </div>
      )}
    </div>
  );
}
