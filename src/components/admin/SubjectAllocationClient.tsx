"use client";

import { useState, useMemo } from "react";
import { saveClassSubjectsAction } from "@/app/admin/subjects/actions";
import Toast from "@/components/ui/Toast";

export default function SubjectAllocationClient({ 
  subjects, 
  allocations, 
  classes,
  allMarks
}: { 
  subjects: any[], 
  allocations: any[], 
  classes: string[],
  allMarks: any[]
}) {
  const [selectedClass, setSelectedClass] = useState("P1");
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  // Get currently allocated subject IDs for the selected class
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

  // --- ANALYTICS: Calculate Best Performing Subjects for this class ---
  const topPerformingSubjects = useMemo(() => {
    // 1. Filter marks for learners in the currently selected class
    const classMarks = allMarks.filter(m => m.learner.classLevel === selectedClass);
    
    // 2. Group by subject and calculate average
    const subjectScores: Record<string, { total: number, count: number, name: string }> = {};
    
    classMarks.forEach(mark => {
      if (!subjectScores[mark.subjectId]) {
        subjectScores[mark.subjectId] = { total: 0, count: 0, name: mark.subject.name };
      }
      subjectScores[mark.subjectId].total += mark.score;
      subjectScores[mark.subjectId].count += 1;
    });

    // 3. Format into array, calculate average, and sort descending
    return Object.values(subjectScores)
      .map(s => ({
        name: s.name,
        average: s.count > 0 ? (s.total / s.count) : 0
      }))
      .sort((a, b) => b.average - a.average)
      .slice(0, 3); // Get Top 3
  }, [allMarks, selectedClass]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await saveClassSubjectsAction(selectedClass, selectedSubjects);
      if (res.success) {
        setToast({ msg: `Subjects saved successfully for ${selectedClass}`, type: "success" });
      } else {
        setToast({ msg: "Error saving subjects", type: "error" });
      }
    } catch (error) {
      setToast({ msg: "A network error occurred.", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* LEFT COLUMN: Allocation UI */}
      <div className="lg:col-span-2 bg-white p-4 sm:p-6 rounded-xl border border-gray-200 shadow-sm">
        
        {/* Header Controls */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
          <div className="w-full sm:w-1/2">
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Select Class</label>
            <select 
              value={selectedClass} 
              onChange={(e) => handleClassChange(e.target.value)}
              className="w-full rounded-lg border-gray-300 border p-2.5 text-sm font-bold text-primary outline-none focus:ring-2 focus:ring-primary cursor-pointer"
            >
              {classes.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          
          <div className="w-full sm:w-1/2">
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
            <span className="text-xs text-gray-500 font-semibold">{selectedSubjects.length} selected</span>
          </div>
          
          {subjects.length === 0 && <p className="text-sm text-gray-500 italic py-4">No subjects created yet. Please load defaults or add them in Exams & Subjects.</p>}
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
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

      {/* RIGHT COLUMN: Insights & Analytics */}
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="bg-accent/10 p-2 rounded-lg text-accent">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
            </div>
            <h3 className="font-bold text-gray-800">Top Performing Subjects</h3>
          </div>
          <p className="text-xs text-gray-500 mb-4">Based on average exam scores for {selectedClass}.</p>

          {topPerformingSubjects.length === 0 ? (
            <p className="text-sm text-gray-400 italic">No marks entered for {selectedClass} yet.</p>
          ) : (
            <div className="space-y-4">
              {topPerformingSubjects.map((sub, idx) => (
                <div key={sub.name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-semibold text-gray-700">{idx + 1}. {sub.name}</span>
                    <span className="font-bold text-primary">{sub.average.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full" 
                      style={{ width: `${sub.average}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Info Panel */}
        <div className="bg-primary/5 p-6 rounded-xl border border-primary/10">
          <h3 className="font-bold text-primary mb-2">Why Allocate Subjects?</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            Allocating subjects tells the system exactly what each class is learning. This ensures that:
          </p>
          <ul className="mt-2 text-xs text-gray-600 space-y-1 list-disc pl-4">
            <li>Teachers only see relevant subjects when grading.</li>
            <li>Report cards only print allocated subjects.</li>
            <li>Parents see the correct timetable.</li>
          </ul>
        </div>
      </div>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}