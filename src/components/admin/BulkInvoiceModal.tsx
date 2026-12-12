"use client";

import { useFormState } from "react-dom";
import { useState } from "react";
import {
  bulkInvoiceAction,
  previewBulkInvoiceAction,
  type FinanceState,
} from "@/app/admin/finance/actions";

const initialState: FinanceState = { error: null, success: false };

export default function BulkInvoiceModal({ years, classes }: { years: any[], classes: string[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [previewState, previewAction] = useFormState(previewBulkInvoiceAction, initialState);
  const [resultState, generateAction] = useFormState(bulkInvoiceAction, initialState);
  const [selection, setSelection] = useState({ yearId: "", term: "", classLevel: "" });

  const closeModal = () => {
    setIsOpen(false);
    setSelection({ yearId: "", term: "", classLevel: "" });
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
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50">
              <h3 className="font-bold text-gray-800">Generate Bulk Invoices</h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>

            <div className="p-6 space-y-4">
              {resultState.success ? (
                <div className="text-center space-y-4">
                  <h4 className="text-lg font-bold text-gray-900">Invoice generation complete</h4>
                  <p className="text-sm text-gray-600">{resultState.message}</p>
                  <button onClick={closeModal} className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">Close</button>
                </div>
              ) : !previewState.success || !previewState.preview ? (
                <form action={previewAction} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Academic Year</label>
                    <select name="yearId" required value={selection.yearId} onChange={(e) => setSelection((s) => ({ ...s, yearId: e.target.value }))} className="w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary">
                      <option value="">-- Select Academic Year --</option>
                      {years.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Term</label>
                    <input name="term" required value={selection.term} onChange={(e) => setSelection((s) => ({ ...s, term: e.target.value }))} placeholder="e.g. Term 1" className="w-full rounded border p-2.5 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Class (Optional)</label>
                    <select name="classLevel" value={selection.classLevel} onChange={(e) => setSelection((s) => ({ ...s, classLevel: e.target.value }))} className="w-full rounded border p-2.5 text-sm">
                      <option value="">All Classes</option>
                      {classes.map((className) => <option key={className} value={className}>{className}</option>)}
                    </select>
                  </div>
                  {previewState.error && <p className="text-red-600 font-bold text-sm bg-red-50 p-2 rounded">{previewState.error}</p>}
                  <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-lg hover:bg-indigo-700">Preview invoices</button>
                </form>
              ) : (
                <div className="space-y-4">
                  <h4 className="font-bold text-gray-900">Review before generating</h4>
                  <p className="text-sm text-gray-600">{selection.term} · {years.find((year) => year.id === selection.yearId)?.name || "Selected year"} · {selection.classLevel || "All classes"}</p>
                  <div className="rounded-lg border divide-y text-sm">
                    <div className="flex justify-between p-3"><span>Active enrolled learners</span><strong>{previewState.preview.eligibleCount}</strong></div>
                    <div className="flex justify-between p-3"><span>Invoices to create</span><strong>{previewState.preview.invoiceCount}</strong></div>
                    <div className="flex justify-between p-3"><span>Already invoiced</span><strong>{previewState.preview.alreadyInvoiced}</strong></div>
                    <div className="flex justify-between p-3"><span>Missing fee structure</span><strong>{previewState.preview.missingFeeCount}</strong></div>
                    <div className="flex justify-between p-3 font-bold"><span>Total to bill</span><strong>{previewState.preview.totalAmount.toLocaleString()} UGX</strong></div>
                  </div>
                  <form action={generateAction}>
                    <input type="hidden" name="yearId" value={selection.yearId} />
                    <input type="hidden" name="term" value={selection.term} />
                    <input type="hidden" name="classLevel" value={selection.classLevel} />
                    {resultState.error && <p className="mb-3 rounded bg-red-50 p-2 text-sm font-bold text-red-600">{resultState.error}</p>}
                    <button type="submit" disabled={previewState.preview.invoiceCount === 0} className="w-full rounded-lg bg-indigo-600 py-3 font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-gray-300">Confirm and generate invoices</button>
                  </form>
                  <button onClick={() => setSelection({ yearId: "", term: "", classLevel: "" })} className="w-full text-sm font-semibold text-gray-600 hover:underline">Change selection</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
