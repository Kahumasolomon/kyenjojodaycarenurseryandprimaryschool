"use client";

import { useFormState } from "react-dom";
import { useState } from "react";
import { bulkInvoiceAction, type FinanceState } from "@/app/admin/finance/actions";

export default function BulkInvoiceModal({ years, classes }: { years: any[], classes: string[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, action] = useFormState(bulkInvoiceAction, { error: null, success: false });

  const closeModal = () => {
    setIsOpen(false);
    // Note: State will persist until the next successful submission, 
    // but the modal will close so the user can see the result on the page.
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="rounded-md bg-indigo-600 px-3 py-2 text-xs sm:text-sm font-bold text-white hover:bg-indigo-700 shadow-sm transition"
      >
        Bulk Invoice
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
              <h3 className="font-bold text-gray-800">Generate Bulk Invoices</h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            
            <div className="p-6">
              {!state.success ? (
                <form action={action} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Academic Year</label>
                    <select name="yearId" required className="w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary">
                      <option value="">-- Select Academic Year --</option>
                      {years.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Term</label>
                    <input name="term" required placeholder="e.g. Term 1" className="w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Class (Optional)</label>
                    <select name="classLevel" className="w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary">
                      <option value="">All Classes</option>
                      {classes.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  {state.error && <p className="text-red-600 font-bold text-sm bg-red-50 p-2 rounded">{state.error}</p>}
                  
                  <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-lg hover:bg-indigo-700 transition mt-2">
                    Generate Invoices
                  </button>
                </form>
              ) : (
                <div className="text-center space-y-4">
                  <div className="mx-auto w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <h4 className="text-lg font-bold text-gray-900">Success!</h4>
                  <p className="text-sm text-gray-600">{state.message}</p>
                  <button onClick={closeModal} className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition">
                    Close
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}