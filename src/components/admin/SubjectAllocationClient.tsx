"use client";

import { useState } from "react";
import Link from "next/link";
import { saveClassSubjectsAction } from "@/app/admin/subjects/actions";
import { useRouter } from "next/navigation";

export default function SubjectAllocationClient({
  classes,
  subjects,
  currentClass,
  assignedIds
}: {
  classes: string[];
  subjects: { id: string; name: string }[];
  currentClass: string;
  assignedIds: string[];
}) {
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(assignedIds);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const router = useRouter();

  const handleToggle = (id: string) => {
    setSelectedSubjects(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await saveClassSubjectsAction(currentClass, selectedSubjects);
      if (res.success) {
        setToast({ msg: `Subjects saved successfully for ${currentClass}`, type: "success" });
        setTimeout(() => setToast(null), 3000);
        router.refresh();
      } else {
        setToast({ msg: "Failed to save subjects.", type: "error" });
        setTimeout(() => setToast(null), 3000);
      }
    } catch (error) {
      setToast({ msg: "An unexpected error occurred.", type: "error" });
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 rounded-lg px-6 py-3 text-sm font-bold shadow-xl ${
          toast.type === "success" ? "bg-green-600 text-white" : "bg-red-600 text-white"
        }`}>
          {toast.msg}
        </div>
      )}

      {/* Class Selector */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <label className="block text-sm font-bold text-gray-700 mb-2">Select Class</label>
        <div className="flex flex-wrap gap-2">
          {classes.map(c => (
            <Link 
              key={c} 
              href={`/admin/subjects?class=${c}`} 
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition ${currentClass === c ? 'bg-primary text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            >
              {c}
            </Link>
          ))}
        </div>
      </div>

      {/* Subject Checkboxes */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <h2 className="text-lg font-bold text-gray-800 mb-4 pb-2 border-b">
          Subjects for {currentClass}
        </h2>

        {subjects.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-sm text-gray-500 mb-2">No subjects have been created yet.</p>
            <p className="text-xs text-gray-400">Click "Load Standard Subjects" at the top to get started quickly.</p>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mb-6">
              {subjects.map(sub => (
                <label key={sub.id} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition ${
                  selectedSubjects.includes(sub.id) ? 'border-primary bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                }`}>
                  <input 
                    type="checkbox" 
                    checked={selectedSubjects.includes(sub.id)}
                    onChange={() => handleToggle(sub.id)}
                    className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary"
                  />
                  <span className="font-semibold text-gray-800 text-sm">{sub.name}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end pt-4 border-t">
              <button 
                onClick={handleSave}
                disabled={saving}
                className="bg-gray-900 text-white px-6 py-2.5 rounded-md font-bold hover:bg-black transition shadow-sm disabled:opacity-50"
              >
                {saving ? "Saving..." : `Save Subjects for ${currentClass}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}