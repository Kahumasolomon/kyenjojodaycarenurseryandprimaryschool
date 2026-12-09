import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  await requireAdmin();
  
  const payments = await prisma.feePayment.findMany({
    include: { invoice: { include: { learner: true } } },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Finance Overview</h1>
          <p className="text-sm text-gray-500">Monitor Bursar transactions and set school fees.</p>
        </div>
        <Link href="/admin/finance/settings" className="rounded bg-gray-900 text-white px-4 py-2 text-sm font-bold hover:bg-black transition">
          Manage Fee Structure
        </Link>
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-gray-50 font-bold">All Transactions (Recorded by Bursar)</div>
        <table className="w-full text-left text-sm">
          <thead className="border-b">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Learner</th>
              <th className="px-4 py-3">Term</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payments.map(p => (
              <tr key={p.id}>
                <td className="px-4 py-3">{new Date(p.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3 font-semibold">{p.invoice.learner.firstName} {p.invoice.learner.lastName}</td>
                <td className="px-4 py-3">{p.invoice.term}</td>
                <td className="px-4 py-3">{p.method}</td>
                <td className="px-4 py-3 text-right font-bold text-green-600">{p.amount.toLocaleString()} UGX</td>
              </tr>
            ))}
            {payments.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">No transactions yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}