import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";
import ReceiptModal from "@/components/admin/ReceiptModal";

export const dynamic = "force-dynamic";

export default async function BursarPaymentsPage() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "BURSAR" && user.role !== "ADMIN")) redirect("/login");

  const payments = await prisma.feePayment.findMany({
    include: { invoice: { include: { learner: true } } },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Payment Ledger</h1>
          <p className="text-sm text-gray-500">All payments received by the school.</p>
        </div>
        <Link href="/bursar" className="text-sm font-semibold text-primary hover:underline">&larr; Back to Dashboard</Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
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
                  <ReceiptModal paymentId={p.id} buttonStyle="icon" />
                </td>
              </tr>
            ))}
            {payments.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-500">No payments recorded yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}