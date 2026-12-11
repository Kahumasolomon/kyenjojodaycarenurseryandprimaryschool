"use client";

import { useState, useMemo } from "react";
import { useFormState } from "react-dom";
import { 
  createFeeStructureAction, 
  updateFeeStructureAction, 
  deleteFeeStructureAction 
} from "./actions";
import CurrencyInput from "@/components/admin/CurrencyInput";

export default function FeeStructureClient({ 
  initialStructures, 
  years 
}: { 
  initialStructures: any[], 
  years: any[] 
}) {
  const [search, setSearch] = useState("");
  
  // Modal States
  const [editingFee, setEditingFee] = useState<any>(null);
  const [deletingFee, setDeletingFee] = useState<any>(null);

  const [updateState, updateAction] = useFormState(updateFeeStructureAction, { error: null, success: false });
  const [deleteState, deleteAction] = useFormState(deleteFeeStructureAction, { error: null, success: false });

  // Close modals on success
  if (updateState.success && editingFee) setEditingFee(null);
  if (deleteState.success && deletingFee) setDeletingFee(null);

  const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

  // Filtering Logic
  const filteredStructures = useMemo(() => {
    let result = initialStructures;
    if (search) {
      const lower = search.toLowerCase();
      result = result.filter(s => 
        s.classLevel.toLowerCase().includes(lower) ||
        s.term.toLowerCase().includes(lower) ||
        s.amount.toString().includes(lower)
      );
    }
    return result;
  }, [initialStructures, search]);

  // Grouping Logic
  const grouped = useMemo(() => {
    const g: Record<string, typeof filteredStructures> = {};
    filteredStructures.forEach(s => {
      if (!g[s.classLevel]) g[s.classLevel] = [];
      g[s.classLevel].push(s);
    });
    return g;
  }, [filteredStructures]);

  return (
    <div className="grid gap-6 md:grid-cols-3">
      
      {/* LEFT: ADD FORM */}
      <div className="md:col-span-1">
        <form action={createFeeStructureAction} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4 sticky top-6">
          <h2 className="text-lg font-bold text-primary">Add New Fee</h2>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Class</label>
            <select name="classLevel" required className="w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary">
              {classes.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Term</label>
            <input name="term" required placeholder="e.g. Term 1" className="w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Amount (UGX)</label>
            <CurrencyInput name="amount" required />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">Academic Year</label>
            <select name="yearId" className="w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary">
              <option value="">Current Year</option>
              {years.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}
            </select>
          </div>
          <button type="submit" className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-bold text-white hover:bg-primary-dark transition shadow-sm">
            Save Fee Structure
          </button>
        </form>
      </div>

      {/* RIGHT: DISPLAY & SEARCH */}
      <div className="md:col-span-2 space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          <input 
            type="text" 
            placeholder="Search by class, term or amount..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 shadow-sm text-sm focus:ring-2 focus:ring-primary bg-white" 
          />
        </div>

        {Object.keys(grouped).length === 0 && (
          <div className="bg-white p-10 rounded-xl border text-center text-gray-500">
            No fee structures found.
          </div>
        )}

        {Object.entries(grouped).map(([className, fees]) => (
          <div key={className} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b flex justify-between items-center">
              <h3 className="font-bold text-gray-800">{className}</h3>
              <span className="text-xs text-gray-500">{fees.length} entries</span>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-2">Term</th>
                  <th className="px-4 py-2">Year</th>
                  <th className="px-4 py-2 text-right">Amount</th>
                  <th className="px-4 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {fees.map(f => (
                  <tr key={f.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 font-semibold">{f.term}</td>
                    <td className="px-4 py-3 text-gray-500">{f.academicYear?.name || "Current"}</td>
                    <td className="px-4 py-3 text-right font-bold text-primary">{f.amount.toLocaleString()} UGX</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button onClick={() => setEditingFee(f)} className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1.5 rounded-md hover:bg-blue-100 transition">Edit</button>
                      <button onClick={() => setDeletingFee(f)} className="text-xs font-bold text-red-600 bg-red-50 px-2.5 py-1.5 rounded-md hover:bg-red-100 transition">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      {/* EDIT MODAL */}
      {editingFee && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
              <h3 className="font-bold text-gray-800">Edit Fee Structure</h3>
              <button onClick={() => setEditingFee(null)} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-6">
              <form action={updateAction} className="space-y-4">
                <input type="hidden" name="id" value={editingFee.id} />
                <div className="bg-blue-50 p-3 rounded text-sm text-blue-800 mb-4">
                  Updating <strong>{editingFee.classLevel} - {editingFee.term}</strong>. 
                  This action will require your password.
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">New Amount (UGX)</label>
                  <CurrencyInput name="amount" defaultValue={editingFee.amount} required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1 text-red-600">Admin Password *</label>
                  <input name="password" type="password" required placeholder="Enter your password to confirm" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-red-500 bg-red-50/30" />
                </div>
                {updateState?.error && <p className="text-red-600 font-bold text-sm bg-red-50 p-2 rounded">{updateState.error}</p>}
                <button type="submit" className="w-full bg-primary text-white font-bold py-3 rounded-lg hover:bg-primary-dark transition">Save Changes</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deletingFee && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b bg-red-50">
              <h3 className="font-bold text-red-800">Delete Fee Structure</h3>
              <button onClick={() => setDeletingFee(null)} className="text-red-400 hover:text-red-600 text-xl">&times;</button>
            </div>
            <div className="p-6">
              <form action={deleteAction} className="space-y-4">
                <input type="hidden" name="id" value={deletingFee.id} />
                <p className="text-sm text-gray-600 mb-4">
                  Are you sure you want to delete the fee structure for <strong>{deletingFee.classLevel} - {deletingFee.term}</strong>? This cannot be undone.
                </p>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1 text-red-600">Admin Password *</label>
                  <input name="password" type="password" required placeholder="Enter your password to confirm" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-red-500 bg-red-50/30" />
                </div>
                {deleteState?.error && <p className="text-red-600 font-bold text-sm bg-red-50 p-2 rounded">{deleteState.error}</p>}
                <button type="submit" className="w-full bg-red-600 text-white font-bold py-3 rounded-lg hover:bg-red-700 transition">Yes, Delete Permanently</button>
              </form>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}