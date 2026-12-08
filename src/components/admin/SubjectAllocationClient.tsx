"use client";

import { useState } from "react";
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
  // State to track the currently selected class
  const [selectedClass, setSelectedClass] = useState("P1");
  // State to track if the save operation is in progress
  const [saving, setSaving] = useState(false);

  // Filter allocations to get the subject IDs currently assigned to the selected class
  const allocatedSubjectIds = allocations
    .filter(a => a.classLevel === selectedClass)
    .map(a => a.subjectId);

  // State to hold the array of selected subject IDs for the form
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(allocatedSubjectIds);

  // Toggle a subject on/off when a checkbox is clicked
  const handleToggle = (id: string) => {
    setSelectedSubjects(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  // When the user selects a different class, update the checkboxes to reflect that class's subjects
  const handleClassChange = (cls: string) => {
    setSelectedClass(cls);
    setSelectedSubjects(allocations.filter(a => a.classLevel === cls).map(a => a.subjectId));
  };

  // Save the selected subjects to the database
  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await saveClassSubjectsAction(selectedClass, selectedSubjects);
      if (res.success) {
        alert(`Subjects saved successfully for ${selectedClass}`);
      } else {
        alert("Error saving subjects");
      }
    } catch (error) {
      console.error(error);
      alert("A network error occurred.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
      {/* Class Selection Dropdown */}
      <div className="mb-6">
        <label className="block text-sm font-bold text-gray-700 mb-2">Select Class to Configure</label>
        <select 
          value={selectedClass} 
          onChange={(e) => handleClassChange(e.target.value)}
          className="w-full sm:w-64 rounded border p-2.5 text-sm font-semibold"
        >
          {classes.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Subjects Checkbox Grid */}
      <div className="space-y-3 mb-6">
        <h3 className="font-bold text-gray-800 border-b pb-2">Available Subjects (Check to allocate)</h3>
        {subjects.length === 0 && <p className="text-sm text-gray-500">No subjects created yet. Please add subjects first.</p>}
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {subjects.map(sub => (
            <label key={sub.id} className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50 transition">
              <input 
                type="checkbox" 
                checked={selectedSubjects.includes(sub.id)}
                onChange={() => handleToggle(sub.id)}
                className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary" 
              />
              <div>
                <p className="font-semibold text-sm text-gray-800">{sub.name}</p>
                <p className="text-xs text-gray-500">{sub.code || "No Code"}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Save Button */}
      <button 
        onClick={handleSave}
        disabled={saving}
        className="w-full sm:w-auto rounded bg-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark transition disabled:opacity-50"
      >
        {saving ? "Saving..." : `Save Subjects for ${selectedClass}`}
      </button>
    </div>
  );
}