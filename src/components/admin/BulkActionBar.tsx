"use client";

import { useState } from "react";
import { bulkPromoteAction, bulkTransferAction, bulkDeleteAction, bulkStatusAction } from "@/app/admin/learners/bulkActions";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

const nextClassMap: Record<string, string> = {
  "Daycare": "Baby Class", "Baby Class": "Middle Class", "Middle Class": "Top Class",
  "Top Class": "P1", "P1": "P2", "P2": "P3", "P3": "P4", "P4": "P5", "P5": "P6", "P6": "P7", "P7": "GRADUATE"
};

export default function BulkActionBar({ selectedIds, allLearners, clearSelection }: { selectedIds: string[], allLearners: any[], clearSelection: () => void }) {
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [showPromote, setShowPromote] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  const [targetClass, setTargetClass] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  if (selectedIds.length === 0) return null;
  const selectedLearners = allLearners.filter(l => selectedIds.includes(l.id));
  const uniqueClasses = [...new Set(selectedLearners.map(l => l.classLevel))];
  const isMixedClasses = uniqueClasses.length > 1;
  const currentClass = uniqueClasses[0];
  const nextClass = nextClassMap[currentClass];
  const promotionOptions = [];
  if (currentClass) {
    promotionOptions.push({ label: `${currentClass} (Repeat)`, value: currentClass });
    if (nextClass) promotionOptions.push({ label: nextClass === "GRADUATE" ? "Graduate (P7)" : `${nextClass} (Promote)`, value: nextClass });
  }

  const runAction = async (action: () => Promise<unknown>, close: () => void) => {
    if (pending) return;
    setPending(true); setError("");
    try { await action(); close(); clearSelection(); }
    catch { setError("The action could not be completed. Please refresh and try again."); }
    finally { setPending(false); }
  };
  const handlePromote = () => { if (!targetClass) return; void runAction(() => bulkPromoteAction(selectedIds, targetClass), () => setShowPromote(false)); };
  const handleTransfer = () => { void runAction(() => bulkTransferAction(selectedIds), () => setShowTransfer(false)); };
  const handleStatus = () => { if (!newStatus) return; void runAction(() => bulkStatusAction(selectedIds, newStatus), () => setShowStatus(false)); };
  const handleDelete = () => { void runAction(() => bulkDeleteAction(selectedIds), () => setShowConfirmDelete(false)); };

  return (
    <>
      <div className="fixed bottom-0 left-0 z-40 flex w-full flex-col items-center justify-between gap-3 border-t bg-white px-4 py-3 text-gray-800 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] sm:bottom-6 sm:left-1/2 sm:w-auto sm:-translate-x-1/2 sm:flex-row sm:justify-start sm:gap-4 sm:rounded-xl sm:border sm:border-gray-700 sm:bg-gray-900 sm:text-white sm:shadow-2xl">
        <div className="flex w-full items-center justify-between sm:w-auto"><span className="whitespace-nowrap text-sm font-bold">{selectedIds.length} Selected</span><button type="button" onClick={clearSelection} className="p-1 text-gray-500 sm:hidden" aria-label="Clear selection">✕</button></div>
        <div className="flex w-full gap-2 overflow-x-auto pb-1 sm:w-auto sm:pb-0">
          <button type="button" onClick={() => setShowStatus(true)} className="flex-1 whitespace-nowrap rounded-md bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 sm:flex-none">Status</button>
          <button type="button" onClick={() => setShowPromote(true)} disabled={isMixedClasses} className="flex-1 whitespace-nowrap rounded-md bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 disabled:opacity-50 sm:flex-none">Promote</button>
          <button type="button" onClick={() => setShowTransfer(true)} className="flex-1 whitespace-nowrap rounded-md bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-700 sm:flex-none">Transfer</button>
          <button type="button" onClick={() => setShowConfirmDelete(true)} className="flex-1 whitespace-nowrap rounded-md bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 sm:flex-none">Delete</button>
        </div>
        <button type="button" onClick={clearSelection} className="hidden text-gray-400 hover:text-white sm:block" aria-label="Clear selection">✕</button>
      </div>

      {showPromote && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><section role="dialog" aria-modal="true" className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl"><h3 className="mb-2 text-lg font-bold">Promote {selectedIds.length} learners</h3>{isMixedClasses ? <p className="mb-4 rounded bg-red-50 p-2 text-sm font-bold text-red-600">Select learners from one class only.</p> : <p className="mb-4 text-sm text-gray-500">Current class: <strong>{currentClass}</strong></p>}<select value={targetClass} onChange={e => setTargetClass(e.target.value)} className="mb-4 w-full rounded border p-2" disabled={isMixedClasses}><option value="">Select target class...</option>{promotionOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select>{error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}<div className="flex gap-2"><button type="button" onClick={() => setShowPromote(false)} disabled={pending} className="flex-1 rounded border p-2 text-sm font-semibold">Cancel</button><button type="button" onClick={handlePromote} disabled={!targetClass || isMixedClasses || pending} className="flex-1 rounded bg-gray-900 p-2 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Please wait…" : "Confirm"}</button></div></section></div>}
      {showStatus && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><section role="dialog" aria-modal="true" className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl"><h3 className="mb-3 text-lg font-bold">Change learner status</h3><select value={newStatus} onChange={e => setNewStatus(e.target.value)} className="mb-4 w-full rounded border p-2"><option value="">Select status...</option><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="TRANSFERRED">Transferred</option><option value="GRADUATED">Graduated</option></select>{error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}<div className="flex gap-2"><button type="button" onClick={() => setShowStatus(false)} disabled={pending} className="flex-1 rounded border p-2 text-sm font-semibold">Cancel</button><button type="button" onClick={handleStatus} disabled={!newStatus || pending} className="flex-1 rounded bg-gray-900 p-2 text-sm font-semibold text-white">{pending ? "Please wait…" : "Update"}</button></div></section></div>}
      {showTransfer && <ConfirmationModal isOpen title={`Transfer ${selectedIds.length} learners?`} message="Their status will be changed to TRANSFERRED. Their school records will remain saved." confirmLabel="Confirm transfer" isPending={pending} onCancel={() => setShowTransfer(false)} onConfirm={handleTransfer} />}
      <ConfirmationModal isOpen={showConfirmDelete} title={`Delete ${selectedIds.length} selected learners?`} message="This permanently deletes the selected learner records and may affect related records. This action cannot be undone." confirmLabel="Delete learners" isPending={pending} onCancel={() => setShowConfirmDelete(false)} onConfirm={handleDelete} />
    </>
  );
}
