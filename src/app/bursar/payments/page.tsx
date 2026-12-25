import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";
import ReceiptModal from "@/components/admin/ReceiptModal";
import { getPublicSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function BursarPaymentsPage() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "BURSAR" && user.role !== "ADMIN")) redirect("/login");

  const settings = await getPublicSettings();
  const payments = await prisma.feePayment.findMany({
    include: { invoice: { include: { learner: true } } },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 sm:px-5 sm:py-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Payment Ledger</h1>
          <p className="text-sm text-gray-500">All payments received by the school.</p>
        </div>
        <Link href="/bursar" className="inline-flex min-h-10 items-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-primary hover:bg-slate-50">&larr; Back to Dashboard</Link>
      </div>

      <div className="space-y-2 sm:hidden">
        {payments.map((p) => (
          <details key={p.id} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-900">{p.invoice.learner.firstName} {p.invoice.learner.lastName}</span><span className="mt-0.5 block text-xs text-slate-500">{new Date(p.createdAt).toLocaleDateString()} · {p.invoice.term}</span></span>
              <span className="shrink-0 text-right"><span className="block text-sm font-bold tabular-nums text-emerald-700">{p.amount.toLocaleString()} UGX</span><span className="text-[11px] text-slate-500">{p.method}</span></span>
            </summary>
            <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-600"><span>Receipt</span><ReceiptModal paymentId={p.id} buttonStyle="icon" logoPath={settings.logo_path} /></div>
          </details>
        ))}
        {payments.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-gray-500">No payments recorded yet.</p>}
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:block">
        <div className="overflow-x-auto overscroll-x-contain">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Learner</th>
              <th className="px-4 py-3">Term</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payments.map(p => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">{new Date(p.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3 font-semibold">{p.invoice.learner.firstName} {p.invoice.learner.lastName}</td>
                <td className="px-4 py-3">{p.invoice.term}</td>
                <td className="px-4 py-3"><span className="bg-gray-100 px-2 py-1 rounded text-xs font-bold">{p.method}</span></td>
                <td className="px-4 py-3 text-right text-green-600 font-bold">{p.amount.toLocaleString()} UGX</td>
                <td className="px-4 py-3 text-right">
                  <ReceiptModal paymentId={p.id} buttonStyle="icon" logoPath={settings.logo_path} />
                </td>
              </tr>
            ))}
            {payments.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-500">No payments recorded yet.</td></tr>}
          </tbody>
        </table>
        </div>
      </div>
      
    </div>
  );
}