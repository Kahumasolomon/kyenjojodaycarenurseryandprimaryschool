"use client";

import { useState } from "react";
import { bulkPromoteAction, bulkTransferAction, bulkDeleteAction, bulkStatusAction } from "@/app/admin/learners/bulkActions";

export default function BulkActionBar({ 
  selectedIds, 
  allLearners,
  clearSelection 
}: { 
  selectedIds: string[], 
  allLearners: any[],
  clearSelection: () => void 
}) {
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [showPromote, setShowPromote] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  const [targetClass, setTargetClass] = useState("");
  const [newStatus, setNewStatus] = useState("");

  if (selectedIds.length === 0) return null;

  const selectedLearners = allLearners.filter(l => selectedIds.includes(l.id));
  const uniqueClasses = [...new Set(selectedLearners.map(l => l.classLevel))];
  const isMixedClasses = uniqueClasses.length > 1;

  const handlePromote = async () => {
    if (!targetClass) return;
    await bulkPromoteAction(selectedIds, targetClass);
    setShowPromote(false);
    clearSelection();
  };

  const handleTransfer = async () => {
    await bulkTransferAction(selectedIds);
    setShowTransfer(false);
    clearSelection();
  };

  const handleStatus = async () => {
    if (!newStatus) return;
    await bulkStatusAction(selectedIds, newStatus);
    setShowStatus(false);
    clearSelection();
  };

  const handleDelete = async () => {
    await bulkDeleteAction(selectedIds);
    setShowConfirmDelete(false);
    clearSelection();
  };

  return (
    <>
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-gray-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-bottom-4">
        <span className="text-sm font-bold whitespace-nowrap">{selectedIds.length} Selected</span>
        <div className="h-6 w-px bg-gray-700"></div>
        <div className="flex gap-2">
          <button 
            onClick={() => setShowStatus(true)} 
            className="rounded-md bg-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/30 transition text-blue-300"
          >
            Status
          </button>
          <button 
            onClick={() => setShowPromote(true)} 
            disabled={isMixedClasses}
            className="rounded-md bg-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/30 transition disabled:opacity-50 disabled:cursor-not-allowed"
            title={isMixedClasses ? "Cannot promote learners from different classes at once" : "Promote"}
          >
            Promote
          </button>
          <button onClick={() => setShowTransfer(true)} className="rounded-md bg-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/30 transition text-yellow-300">Transfer</button>
          <button onClick={() => setShowConfirmDelete(true)} className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold hover:bg-red-700 transition">Delete</button>
        </div>
        <button onClick={clearSelection} className="ml-2 text-gray-400 hover:text-white">✕</button>
      </div>

      {/* PROMOTE MODAL */}
      {showPromote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Promote {selectedIds.length} Learners</h3>
            {isMixedClasses ? (
              <p className="text-sm text-red-600 font-bold mb-4 bg-red-50 p-2 rounded">
                Error: You have selected learners from different classes ({uniqueClasses.join(", ")}). Please filter by one class to promote.
              </p>
            ) : (
              <p className="text-sm text-gray-500 mb-4">Promoting from <strong>{uniqueClasses[0]}</strong>. Select the target class.</p>
            )}
            <select value={targetClass} onChange={(e) => setTargetClass(e.target.value)} className="w-full rounded border p-2 mb-4" disabled={isMixedClasses}>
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
            <div className="flex gap-2">
              <button onClick={() => setShowPromote(false)} className="flex-1 rounded border p-2 text-sm font-semibold">Cancel</button>
              <button onClick={handlePromote} disabled={!targetClass || isMixedClasses} className="flex-1 rounded bg-primary p-2 text-sm font-semibold text-white disabled:opacity-50">Confirm</button>
            </div>
          </div>
        </div>
      )}

      {/* STATUS MODAL */}
      {showStatus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Change Status</h3>
            <p className="text-sm text-gray-500 mb-4">Update the status of {selectedIds.length} learners.</p>
            <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="w-full rounded border p-2 mb-4">
              <option value="">Select Status...</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="TRANSFERRED">Transferred</option>
              <option value="GRADUATED">Graduated</option>
            </select>
            <div className="flex gap-2">
              <button onClick={() => setShowStatus(false)} className="flex-1 rounded border p-2 text-sm font-semibold">Cancel</button>
              <button onClick={handleStatus} disabled={!newStatus} className="flex-1 rounded bg-primary p-2 text-sm font-semibold text-white disabled:opacity-50">Update</button>
            </div>
          </div>
        </div>
      )}

      {/* TRANSFER MODAL */}
      {showTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Transfer {selectedIds.length} Learners?</h3>
            <p className="text-sm text-gray-500 mb-6">This will mark the selected learners as <strong>TRANSFERRED</strong>. They will be removed from active lists but their fee history and report cards will remain safe.</p>
            <div className="flex gap-2">
              <button onClick={() => setShowTransfer(false)} className="flex-1 rounded border p-2 text-sm font-semibold">Cancel</button>
              <button onClick={handleTransfer} className="flex-1 rounded bg-yellow-600 p-2 text-sm font-semibold text-white">Yes, Transfer</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {showConfirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete {selectedIds.length} Learners?</h3>
            <p className="text-sm text-gray-500 mb-6">This will permanently remove all selected learners and their records. This cannot be undone.</p>
            <div className="flex gap-2">
              <button onClick={() => setShowConfirmDelete(false)} className="flex-1 rounded border p-2 text-sm font-semibold">Cancel</button>
              <button onClick={handleDelete} className="flex-1 rounded bg-red-600 p-2 text-sm font-semibold text-white">Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}