"use client";

import { useState, useMemo } from "react";
import { saveClassSubjectsAction } from "@/app/admin/subjects/actions";

export default function SubjectAllocationClient({ 
  subjects, 
  allocations, 
  classes 
}: { 
  subjects: any[], 
  allocations: any[], 
  classes: string[] 
}) {
  const [selectedClass, setSelectedClass] = useState("P1");
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Filter allocations to get the subject IDs currently assigned to the selected class
  const allocatedSubjectIds = allocations
    .filter(a => a.classLevel === selectedClass)
    .map(a => a.subjectId);

  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(allocatedSubjectIds);

  // Handle toggling a subject
  const handleToggle = (id: string) => {
    setSelectedSubjects(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  // When changing class, update the selected checkboxes
  const handleClassChange = (cls: string) => {
    setSelectedClass(cls);
    setSelectedSubjects(allocations.filter(a => a.classLevel === cls).map(a => a.subjectId));
  };

  // Filter subjects based on the search input
  const filteredSubjects = useMemo(() => {
    if (!searchQuery) return subjects;
    return subjects.filter(s => 
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (s.code && s.code.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [subjects, searchQuery]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await saveClassSubjectsAction(selectedClass, selectedSubjects);
      if (res.success) alert(`Subjects saved successfully for ${selectedClass}`);
      else alert("Error saving subjects");
    } catch (error) {
      alert("A network error occurred.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white p-4 sm:p-6 rounded-xl border border-gray-200 shadow-sm">
      
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
        <div className="w-full sm:w-1/3">
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Select Class</label>
          <select 
            value={selectedClass} 
            onChange={(e) => handleClassChange(e.target.value)}
            className="w-full rounded-lg border-gray-300 border p-2.5 text-sm font-bold text-primary outline-none focus:ring-2 focus:ring-primary cursor-pointer"
          >
            {classes.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        
        <div className="w-full sm:w-2/3">
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Search Subjects</label>
          <div className="relative">
            <svg className="w-5 h-5 absolute left-3 top-2.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <input 
              type="text" 
              placeholder="Find a subject..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border-gray-300 border p-2.5 pl-10 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      {/* Subjects Grid */}
      <div className="mb-6">
        <div className="flex justify-between items-end border-b pb-2 mb-3">
          <h3 className="font-bold text-gray-800">Available Subjects</h3>
          <span className="text-xs text-gray-500">{selectedSubjects.length} selected</span>
        </div>
        
        {subjects.length === 0 && <p className="text-sm text-gray-500 italic py-4">No subjects created yet. Please load defaults or add them in Exams & Subjects.</p>}
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
          {filteredSubjects.map(sub => {
            const isSelected = selectedSubjects.includes(sub.id);
            return (
              <label 
                key={sub.id} 
                className={`flex flex-col p-3 rounded-lg border-2 cursor-pointer transition-all ${
                  isSelected ? 'border-primary bg-blue-50/50' : 'border-gray-100 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-bold ${isSelected ? 'text-primary' : 'text-gray-800'}`}>{sub.name}</span>
                  <div className={`w-5 h-5 rounded-md border flex items-center justify-center ${isSelected ? 'bg-primary border-primary' : 'border-gray-300'}`}>
                    {isSelected && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                  </div>
                </div>
                <span className="text-[10px] text-gray-500 mt-1 uppercase tracking-wider">{sub.code || "No Code"}</span>
                {/* Hidden Checkbox for Form Logic */}
                <input 
                  type="checkbox" 
                  className="hidden"
                  checked={isSelected}
                  onChange={() => handleToggle(sub.id)}
                />
              </label>
            );
          })}
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-4 border-t flex justify-end">
        <button 
          onClick={handleSave}
          disabled={saving || subjects.length === 0}
          className="w-full sm:w-auto rounded-lg bg-gray-900 px-8 py-3 text-sm font-bold text-white shadow-md hover:bg-black transition disabled:opacity-50"
        >
          {saving ? "Saving..." : `Save Subjects for ${selectedClass}`}
        </button>
      </div>
    </div>
  );
}