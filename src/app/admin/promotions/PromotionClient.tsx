"use client";

import { useState } from "react";
import { promoteLearnersAction } from "./actions";

export default function PromotionClient({ learners, currentClass }: { learners: any[], currentClass: string }) {
  const [selectedIds, setSelectedIds] = useState<string[]>(learners.map(l => l.id));

  const handleToggle = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleToggleAll = () => {
    if (selectedIds.length === learners.length) setSelectedIds([]);
    else setSelectedIds(learners.map(l => l.id));
  };

  return (
    <form action={promoteLearnersAction} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
      <div className="flex items-center justify-between mb-4 pb-2 border-b">
        <h2 className="text-lg font-bold text-primary">Select Learners to Promote</h2>
        <button type="button" onClick={handleToggleAll} className="text-sm text-blue-600 font-semibold hover:underline">
          {selectedIds.length === learners.length ? "Unselect All" : "Select All"}
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 mb-6 max-h-96 overflow-y-auto">
        {learners.map(l => (
          <label key={l.id} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition ${selectedIds.includes(l.id) ? 'border-primary bg-blue-50' : 'border-gray-200'}`}>
            <input type="checkbox" checked={selectedIds.includes(l.id)} onChange={() => handleToggle(l.id)} className="w-4 h-4 text-primary rounded focus:ring-primary" />
            <div>
              <p className="font-semibold text-sm text-gray-800">{l.firstName} {l.lastName}</p>
              <p className="text-xs text-gray-500">{l.admissionNo}</p>
            </div>
          </label>
        ))}
        {learners.length === 0 && <p className="text-sm text-gray-500">No active learners in {currentClass}.</p>}
      </div>
      {learners.length > 0 && (
        <div className="flex flex-col sm:flex-row items-end gap-4 bg-gray-50 p-4 rounded-lg border">
          <div className="flex-1 w-full">
            <label className="block text-sm font-bold mb-1">Promote Selected To:</label>
            <select name="targetClass" required className="w-full rounded border p-2 text-sm">
              <option value="">Select Target Class...</option>
              <option value="Baby Class">Baby Class</option>
              <option value="Middle Class">Middle Class</option>
              <option value="Top Class">Top Class</option>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
              <option value="P3">P3</option>
              <option value="P4">P4</option>
              <option value="P5">P5</option>
              <option value="P6">P6</option>
              <option value="P7">P7</option>
              <option value="GRADUATE">Graduate (P7 Only)</option>
            </select>
          </div>
          {selectedIds.map(id => <input key={id} type="hidden" name="learnerIds" value={id} />)}
          <button type="submit" disabled={selectedIds.length === 0} className="w-full sm:w-auto rounded-md bg-gray-900 px-6 py-2 text-sm font-bold text-white shadow-sm hover:bg-black transition disabled:opacity-50">
            Promote {selectedIds.length} Learners
          </button>
        </div>
      )}
    </form>
  );
}