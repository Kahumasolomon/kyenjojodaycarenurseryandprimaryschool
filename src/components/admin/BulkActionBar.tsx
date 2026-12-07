"use client";

import { useState } from "react";
import { bulkPromoteAction, bulkTransferAction, bulkDeleteAction, bulkStatusAction } from "@/app/admin/learners/bulkActions";

const nextClassMap: Record<string, string> = {
  "Daycare": "Baby Class",
  "Baby Class": "Middle Class",
  "Middle Class": "Top Class",
  "Top Class": "P1",
  "P1": "P2",
  "P2": "P3",
  "P3": "P4",
  "P4": "P5",
  "P5": "P6",
  "P6": "P7",
  "P7": "GRADUATE"
};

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
  const currentClass = uniqueClasses[0];
  const nextClass = nextClassMap[currentClass];

  // Build strict promotion options
  const promotionOptions = [];
  if (currentClass) {
    promotionOptions.push({ label: `${currentClass} (Repeat)`, value: currentClass });
    if (nextClass) {
      promotionOptions.push({ 
        label: nextClass === "GRADUATE" ? "Graduate (P7 Completed)" : `${nextClass} (Promote)`, 
        value: nextClass 
      });
    }
  }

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
      {/* FLOATING BAR (Mobile Friendly) */}
      <div className="fixed bottom-0 left-0 w-full sm:bottom-6 sm:left-1/2 sm:-translate-x-1/2 sm:w-auto z-40 bg-white sm:bg-gray-900 border-t sm:border sm:border-gray-700 text-gray-800 sm:text-white px-4 py-3 sm:rounded-xl shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] sm:shadow-2xl flex flex-col sm:flex-row items-center justify-between sm:justify-start gap-3 sm:gap-4 animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-4">
        
        <div className="flex items-center justify-between w-full sm:w-auto">
          <span className="text-sm font-bold whitespace-nowrap">{selectedIds.length} Selected</span>
          <button onClick={clearSelection} className="sm:hidden text-gray-400 hover:text-gray-600 p-1">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="hidden sm:block h-6 w-px bg-gray-700"></div>
        
        <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <button onClick={() => setShowStatus(true)} className="flex-1 sm:flex-none rounded-md bg-gray-100 sm:bg-white/10 px-3 py-2 text-xs font-semibold text-gray-700 sm:text-white hover:bg-gray-200 sm:hover:bg-white/20 transition whitespace-nowrap">
            Status
          </button>
          <button 
            onClick={() => setShowPromote(true)} 
            disabled={isMixedClasses}
            className="flex-1 sm:flex-none rounded-md bg-gray-100 sm:bg-white/10 px-3 py-2 text-xs font-semibold text-gray-700 sm:text-white hover:bg-gray-200 sm:hover:bg-white/20 transition disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            Promote
          </button>
          <button onClick={() => setShowTransfer(true)} className="flex-1 sm:flex-none rounded-md bg-gray-100 sm:bg-white/10 px-3 py-2 text-xs font-semibold text-gray-700 sm:text-white hover:bg-gray-200 sm:hover:bg-white/20 transition whitespace-nowrap">
            Transfer
          </button>
          <button onClick={() => setShowConfirmDelete(true)} className="flex-1 sm:flex-none rounded-md bg-red-50 sm:bg-red-600 px-3 py-2 text-xs font-semibold text-red-600 sm:text-white hover:bg-red-100 sm:hover:bg-red-700 transition whitespace-nowrap">
            Delete
          </button>
        </div>

        <button onClick={clearSelection} className="hidden sm:block ml-2 text-gray-400 hover:text-white">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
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
              <p className="text-sm text-gray-500 mb-4">Current Class: <strong>{currentClass}</strong></p>
            )}
            <select value={targetClass} onChange={(e) => setTargetClass(e.target.value)} className="w-full rounded border p-2 mb-4" disabled={isMixedClasses}>
              <option value="">Select Target Class...</option>
              {promotionOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button onClick={() => setShowPromote(false)} className="flex-1 rounded border p-2 text-sm font-semibold">Cancel</button>
              <button onClick={handlePromote} disabled={!targetClass || isMixedClasses} className="flex-1 rounded bg-gray-900 p-2 text-sm font-semibold text-white disabled:opacity-50">Confirm</button>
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
              <button onClick={handleStatus} disabled={!newStatus} className="flex-1 rounded bg-gray-900 p-2 text-sm font-semibold text-white disabled:opacity-50">Update</button>
            </div>
          </div>
        </div>
      )}

      {/* TRANSFER MODAL */}
      {showTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 bg-gray-100 text-gray-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Transfer {selectedIds.length} Learners?</h3>
            <p className="text-sm text-gray-500 mb-6">This will mark the selected learners as <strong>TRANSFERRED</strong>. They will be removed from active lists but their data will remain safe.</p>
            <div className="flex gap-2">
              <button onClick={() => setShowTransfer(false)} className="flex-1 rounded border p-2 text-sm font-semibold">Cancel</button>
              <button onClick={handleTransfer} className="flex-1 rounded bg-gray-900 p-2 text-sm font-semibold text-white">Yes, Transfer</button>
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