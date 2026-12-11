"use client";

import { useState } from "react";

export default function LearnerSearchInput({ 
  learners, 
  selectedId, 
  onSelect, 
  placeholder = "Search by name or Adm No..." 
}: { 
  learners: any[], 
  selectedId: string, 
  onSelect: (id: string) => void,
  placeholder?: string
}) {
  const [search, setSearch] = useState("");

  const filtered = learners.filter(l => 
    l.firstName.toLowerCase().includes(search.toLowerCase()) ||
    l.lastName.toLowerCase().includes(search.toLowerCase()) ||
    l.admissionNo.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 10); // Show top 10 results

  const selectedLearner = learners.find(l => l.id === selectedId);

  return (
    <div className="relative">
      <input
        type="text"
        value={selectedId ? (selectedLearner ? `${selectedLearner.firstName} ${selectedLearner.lastName} (${selectedLearner.admissionNo})` : search) : search}
        onChange={(e) => {
          setSearch(e.target.value);
          onSelect(""); // Clear selection if typing
        }}
        placeholder={placeholder}
        className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-primary"
      />
      {search && !selectedId && (
        <div className="absolute z-[110] w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-48 overflow-y-auto">
          {filtered.map(l => (
            <div 
              key={l.id} 
              onClick={() => { onSelect(l.id); setSearch(""); }}
              className="p-3 hover:bg-gray-100 cursor-pointer text-sm border-b last:border-0 flex items-center gap-3"
            >
              {l.photoUrl ? (
                <img src={l.photoUrl} alt="Learner" className="h-8 w-8 rounded-full object-cover" />
              ) : (
                <div className="h-8 w-8 rounded-full bg-gray-200" />
              )}
              <div>
                <span className="font-bold block">{l.firstName} {l.lastName}</span>
                <span className="text-xs text-gray-500">{l.admissionNo} • {l.classLevel}</span>
              </div>
            </div>
          ))}
          {filtered.length === 0 && <div className="p-3 text-sm text-gray-500">No learners found.</div>}
        </div>
      )}
    </div>
  );
}