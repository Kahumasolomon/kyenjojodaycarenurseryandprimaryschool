"use client";

import { useState, useMemo, useEffect } from "react";
import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { 
  createFeeStructureAction, 
  updateFeeStructureAction, 
  deleteFeeStructureAction 
} from "./actions";
import CurrencyInput from "@/components/admin/CurrencyInput";

export default function FeeStructureClient({ initialStructures, terms }: { initialStructures: any[], terms: any[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingFee, setEditingFee] = useState<any>(null);
  const [deletingFee, setDeletingFee] = useState<any>(null);

  const [createState, createAction] = useFormState(createFeeStructureAction, { error: null, success: false });
  const [updateState, updateAction] = useFormState(updateFeeStructureAction, { error: null, success: false });
  const [deleteState, deleteAction] = useFormState(deleteFeeStructureAction, { error: null, success: false });

  const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

  useEffect(() => {
    if (createState.success) { setIsAddOpen(false); router.refresh(); }
    if (updateState.success) { setEditingFee(null); router.refresh(); }
    if (deleteState.success) { setDeletingFee(null); router.refresh(); }
  }, [createState.success, updateState.success, deleteState.success, router]);

  const filteredStructures = useMemo(() => {
    let result = [...initialStructures];
    if (search) {
      const lower = search.toLowerCase();
      result = result.filter(s => 
        s.classLevel.toLowerCase().includes(lower) ||
        s.term.toLowerCase().includes(lower) ||
        s.boardingStatus.toLowerCase().includes(lower) ||
        s.amount.toString().includes(lower)
      );
    }
    result.sort((a, b) => {
      const classDiff = classes.indexOf(a.classLevel) - classes.indexOf(b.classLevel);
      if (classDiff !== 0) return classDiff;
      return a.term.localeCompare(b.term);
    });
    return result;
  }, [initialStructures, search, classes]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative flex-1 w-full">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          <input type="text" placeholder="Search by class, term, status or amount..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 shadow-sm text-sm focus:ring-2 focus:ring-primary bg-white" />
        </div>
        <button onClick={() => setIsAddOpen(true)} className="w-full sm:w-auto rounded-md bg-primary px-6 py-3 text-sm font-bold text-white hover:bg-primary-dark shadow-sm transition">
          + Add Fee Structure
        </button>
      </div>

      <div className="space-y-2 sm:hidden">
        {filteredStructures.map((f) => (
          <details key={f.id} className="rounded-xl border border-gray-200 bg-white px-3 py-3 shadow-sm">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0"><span className="block break-words text-sm font-bold text-primary">{f.classLevel} · {f.term}</span><span className="mt-1 block text-xs text-gray-500">{f.boardingStatus} · {f.academicYear?.name || "Current"}</span></span>
              <span className="shrink-0 text-right text-sm font-bold tabular-nums">{f.amount.toLocaleString()} UGX</span>
            </summary>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
              <span className={`rounded px-2 py-1 text-[10px] font-bold ${f.boardingStatus === "BOARDER" ? "bg-purple-100 text-purple-700" : "bg-green-100 text-green-700"}`}>{f.boardingStatus}</span>
              <div className="flex gap-2">
                <button onClick={() => setEditingFee(f)} className="min-h-10 rounded-lg bg-blue-50 px-3 text-xs font-bold text-blue-700">Edit</button>
                <button onClick={() => setDeletingFee(f)} className="min-h-10 rounded-lg bg-red-50 px-3 text-xs font-bold text-red-700">Delete</button>
              </div>
            </div>
          </details>
        ))}
        {filteredStructures.length === 0 && <p className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">No fee structures match this search.</p>}
      </div>

      <div className="hidden bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden sm:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 font-semibold text-gray-600">Class</th>
                <th className="px-4 py-3 font-semibold text-gray-600">Term</th>
                <th className="px-4 py-3 font-semibold text-gray-600">Status</th>
                <th className="px-4 py-3 font-semibold text-gray-600">Academic Year</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600">Amount (UGX)</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredStructures.map(f => (
                <tr key={f.id} className="hover:bg-gray-50 transition">
                  <td className="px-4 py-3 font-bold text-primary">{f.classLevel}</td>
                  <td className="px-4 py-3 font-semibold">{f.term}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-[10px] font-bold ${f.boardingStatus === 'BOARDER' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'}`}>
                      {f.boardingStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{f.academicYear?.name || "Current"}</td>
                  <td className="px-4 py-3 text-right font-bold">{f.amount.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button onClick={() => setEditingFee(f)} className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-md hover:bg-blue-100 transition">Edit</button>
                    <button onClick={() => setDeletingFee(f)} className="text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-md hover:bg-red-100 transition">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD MODAL */}
      {isAddOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-y-auto rounded-xl bg-white shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
              <h3 className="font-bold text-gray-800">Add New Fee</h3>
              <button type="button" aria-label="Close add fee form" onClick={() => setIsAddOpen(false)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xl text-gray-500 hover:bg-gray-100">&times;</button>
            </div>
            <div className="p-6">
              <form action={createAction} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Class</label>
                  <select name="classLevel" required className="w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary">
                    {classes.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Academic year and term</label>
                  <select name="academicTermId" required defaultValue="" className="w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary">
                    <option value="">Select academic term</option>
                    {terms.map((term) => <option key={term.id} value={term.id}>{term.academicYear.name} · {term.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Boarding Status</label>
                  <select name="boardingStatus" required className="w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary">
                    <option value="DAY">Day Scholar</option>
                    <option value="BOARDER">Boarder</option>
                    <option value="ALL">Same for Both</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">Amount (UGX)</label>
                  <CurrencyInput name="amount" required />
                </div>
                {createState.error && <p className="text-red-600 font-bold text-sm bg-red-50 p-2 rounded">{createState.error}</p>}
                <button type="submit" className="w-full bg-primary text-white font-bold py-3 rounded-lg hover:bg-primary-dark transition mt-2">Save Fee Structure</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingFee && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-y-auto rounded-xl bg-white shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
              <h3 className="font-bold text-gray-800">Edit Fee Structure</h3>
              <button type="button" aria-label="Close edit fee form" onClick={() => setEditingFee(null)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xl text-gray-500 hover:bg-gray-100">&times;</button>
            </div>
            <div className="p-6">
              <form action={updateAction} className="space-y-4">
                <input type="hidden" name="id" value={editingFee.id} />
                <div className="bg-blue-50 p-3 rounded text-sm text-blue-800 mb-2">
                  Updating <strong>{editingFee.classLevel} - {editingFee.term} ({editingFee.boardingStatus})</strong>.
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">New Amount (UGX)</label>
                  <CurrencyInput name="amount" defaultValue={editingFee.amount} required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-red-600 mb-1">Admin Password *</label>
                  <input name="password" type="password" required placeholder="Enter password to confirm" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-red-500 bg-red-50/30" />
                </div>
                {updateState.error && <p className="text-red-600 font-bold text-sm bg-red-50 p-2 rounded">{updateState.error}</p>}
                <button type="submit" className="w-full bg-primary text-white font-bold py-3 rounded-lg hover:bg-primary-dark transition mt-2">Save Changes</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deletingFee && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-y-auto rounded-xl bg-white shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center p-4 border-b bg-red-50">
              <h3 className="font-bold text-red-800">Delete Fee Structure</h3>
              <button type="button" aria-label="Close delete fee confirmation" onClick={() => setDeletingFee(null)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xl text-red-500 hover:bg-red-100">&times;</button>
            </div>
            <div className="p-6">
              <form action={deleteAction} className="space-y-4">
                <input type="hidden" name="id" value={deletingFee.id} />
                <p className="text-sm text-gray-600 mb-2">
                  Are you sure you want to delete the fee structure for <strong>{deletingFee.classLevel} - {deletingFee.term} ({deletingFee.boardingStatus})</strong>?
                </p>
                <div>
                  <label className="block text-xs font-bold text-red-600 mb-1">Admin Password *</label>
                  <input name="password" type="password" required placeholder="Enter password to confirm" className="w-full rounded border p-3 text-sm focus:ring-2 focus:ring-red-500 bg-red-50/30" />
                </div>
                {deleteState.error && <p className="text-red-600 font-bold text-sm bg-red-50 p-2 rounded">{deleteState.error}</p>}
                <button type="submit" className="w-full bg-red-600 text-white font-bold py-3 rounded-lg hover:bg-red-700 transition mt-2">Yes, Delete Permanently</button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}