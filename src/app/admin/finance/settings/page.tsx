import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { saveFeeStructureAction } from "./actions";
import Link from "next/link";

export default async function FeeSettingsPage() {
  await requireAdmin();
  const years = await prisma.academicYear.findMany();
  const structures = await prisma.feeStructure.findMany({ include: { academicYear: true }, orderBy: { classLevel: "asc" } });
  
  const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="font-serif text-2xl font-bold text-primary">Standard Fee Structure</h1>
        <Link href="/admin/finance" className="text-sm font-semibold text-primary hover:underline">&larr; Back to Finance</Link>
      </div>

      <form action={saveFeeStructureAction} className="bg-white p-6 rounded-xl border shadow-sm grid grid-cols-1 sm:grid-cols-5 gap-4 items-end">
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">Class</label>
          <select name="classLevel" required className="w-full rounded border p-2 text-sm">
            {classes.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">Term</label>
          <input name="term" required placeholder="e.g. Term 1" className="w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">Amount (UGX)</label>
          <input type="number" name="amount" required className="w-full rounded border p-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-600 mb-1">Year</label>
          <select name="yearId" className="w-full rounded border p-2 text-sm">
            <option value="">Current</option>
            {years.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}
          </select>
        </div>
        <button type="submit" className="bg-gray-900 text-white px-4 py-2 rounded font-bold text-sm hover:bg-black transition">Save Fee</button>
      </form>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Term</th>
              <th className="px-4 py-3">Year</th>
              <th className="px-4 py-3 text-right">Standard Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {structures.map(s => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-bold">{s.classLevel}</td>
                <td className="px-4 py-3">{s.term}</td>
                <td className="px-4 py-3">{s.academicYear?.name || "Current"}</td>
                <td className="px-4 py-3 text-right font-bold text-primary">{s.amount.toLocaleString()} UGX</td>
              </tr>
            ))}
            {structures.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-gray-500">No standard fees set yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}