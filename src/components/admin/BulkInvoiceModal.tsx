"use client";

import { useFormState } from "react-dom";
import { useState } from "react";
import {
  bulkInvoiceAction,
  previewBulkInvoiceAction,
  type FinanceState,
} from "@/app/admin/finance/actions";

const initialState: FinanceState = { error: null, success: false };

export default function BulkInvoiceModal({ terms, classes }: { terms: any[], classes: string[] }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} className="min-h-11 rounded-md bg-indigo-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 sm:text-sm">
        Bulk Invoice
      </button>
      {isOpen && <BulkInvoiceDialog terms={terms} classes={classes} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function BulkInvoiceDialog({ terms, classes, onClose }: { terms: any[]; classes: string[]; onClose: () => void }) {
  const [previewState, previewAction] = useFormState(previewBulkInvoiceAction, initialState);
  const [resultState, generateAction] = useFormState(bulkInvoiceAction, initialState);
  const [selection, setSelection] = useState({ academicTermId: "", classLevel: "" });
  const selectedTerm = terms.find((term) => term.id === selection.academicTermId);
  const preview = previewState.preview;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-sm sm:items-center sm:p-4" role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="bulk-invoice-title" className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-xl bg-white shadow-2xl sm:max-h-[calc(100dvh-2rem)]">
        <div className="flex justify-between items-center p-4 border-b bg-gray-50">
          <h3 id="bulk-invoice-title" className="min-w-0 break-words font-bold text-gray-800">Generate Bulk Invoices</h3>
          <button type="button" onClick={onClose} aria-label="Close bulk invoice dialog" className="ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700">&times;</button>
        </div>
        <div className="space-y-4 p-4 sm:p-6">
          {resultState.success ? (
            <div className="text-center space-y-4">
              <h4 className="text-lg font-bold text-gray-900">Invoice generation complete</h4>
              <p className="text-sm text-gray-600">{resultState.message}</p>
              <button onClick={onClose} className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">Close</button>
            </div>
          ) : !previewState.success || !preview ? (
            <form action={previewAction} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">Academic year and term</label>
                <select name="academicTermId" required value={selection.academicTermId} onChange={(e) => setSelection((s) => ({ ...s, academicTermId: e.target.value }))} className="w-full rounded border p-2.5 text-sm focus:ring-2 focus:ring-primary">
                  <option value="">-- Select configured term --</option>
                  {terms.map((term) => <option key={term.id} value={term.id}>{term.academicYear.name} · {term.name}</option>)}
                </select>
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
              <p className="text-sm text-gray-600">{selectedTerm ? `${selectedTerm.academicYear.name} · ${selectedTerm.name}` : "No term selected"} · {selection.classLevel || "All classes"}</p>
              <div className="divide-y rounded-lg border text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2 p-3"><span>Active enrolled learners</span><strong>{preview.eligibleCount}</strong></div>
                <div className="flex justify-between p-3"><span>Invoices to create</span><strong>{preview.invoiceCount}</strong></div>
                <div className="flex justify-between p-3"><span>Already invoiced</span><strong>{preview.alreadyInvoiced}</strong></div>
                <div className="flex justify-between p-3"><span>Missing fee structure</span><strong>{preview.missingFeeCount}</strong></div>
                <div className="flex flex-wrap items-start justify-between gap-2 p-3 font-bold"><span>Total to bill</span><strong>{preview.totalAmount.toLocaleString()} UGX</strong></div>
              </div>
              <form action={generateAction}>
                <input type="hidden" name="academicTermId" value={selection.academicTermId} />
                <input type="hidden" name="classLevel" value={selection.classLevel} />
                {resultState.error && <p className="mb-3 rounded bg-red-50 p-2 text-sm font-bold text-red-600">{resultState.error}</p>}
                <button type="submit" disabled={preview.invoiceCount === 0} className="w-full rounded-lg bg-indigo-600 py-3 font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-gray-300">Confirm and generate invoices</button>
              </form>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
