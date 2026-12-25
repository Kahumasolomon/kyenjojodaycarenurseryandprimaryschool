"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { FinanceState } from "@/app/admin/finance/actions";
import type { LearnerProfile } from "@prisma/client";

export function InvoiceForm({ action, learners }: { action: (prev: FinanceState, fd: FormData) => Promise<FinanceState>, learners: LearnerProfile[] }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.refresh();
    }
  }, [state?.success, router]);

  return (
    <form action={formAction} className="w-full min-w-0 space-y-4 rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
      <h2 className="text-lg font-bold text-primary">Create Fee Invoice</h2>
      <div>
        <label className="block text-sm font-medium">Learner</label>
        <select name="learnerId" required className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2">
          <option value="">Select Learner...</option>
          {learners.map(l => (
            <option key={l.id} value={l.id}>{l.firstName} {l.lastName} ({l.admissionNo})</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium">Term / Description</label>
        <input name="term" placeholder="e.g. Term 1 2024 Tuition" required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
      </div>
      <div>
        <label className="block text-sm font-medium">Amount (UGX)</label>
        <input name="amount" type="number" required min="1" className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
      </div>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">Create Invoice</button>
    </form>
  );
}

export function PaymentForm({ action, invoiceId }: { action: (prev: FinanceState, fd: FormData) => Promise<FinanceState>, invoiceId: string }) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.refresh();
    }
  }, [state?.success, router]);

  return (
    <form action={formAction} className="mt-3 min-w-0 space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <p className="text-xs font-semibold text-gray-600">Record Payment</p>
      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
        <input name="amount" type="number" placeholder="Amount" required min="1" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        <select name="method" required className="w-1/2 rounded border border-gray-300 px-2 py-1 text-sm">
          <option value="CASH">Cash</option>
          <option value="MOBILE_MONEY">Mobile Money</option>
          <option value="BANK">Bank</option>
        </select>
      </div>
      <input name="reference" placeholder="Reference (Optional)" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
      {state?.error && <p className="text-xs text-red-600">{state.error}</p>}
      <button type="submit" className="min-h-11 w-full rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2">Save Payment</button>
    </form>
  );
}