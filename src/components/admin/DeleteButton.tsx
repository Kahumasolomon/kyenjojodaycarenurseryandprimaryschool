"use client";

import { useState } from "react";
import { deleteLearnerAction } from "@/app/admin/learners/actions";

export default function DeleteButton({ id }: { id: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsDeleting(true);
    const formData = new FormData(e.currentTarget);
    await deleteLearnerAction(formData);
    setIsOpen(false);
    setIsDeleting(false);
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="rounded-md bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 transition"
      >
        Delete
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm transition-opacity">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all scale-100">
            <div className="p-6 text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Learner?</h3>
              <p className="text-sm text-gray-500 mb-6">
                Are you sure? All associated grades, fees, and gate logs for this learner will be permanently removed. This cannot be undone.
              </p>
              
              <div className="flex gap-3 justify-center w-full">
                <button 
                  onClick={() => setIsOpen(false)}
                  className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <form onSubmit={handleDelete} className="flex-1">
                  <input type="hidden" name="id" value={id} />
                  <button 
                    type="submit"
                    disabled={isDeleting}
                    className="w-full rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-700 transition disabled:opacity-50"
                  >
                    {isDeleting ? "Deleting..." : "Yes, Delete"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}