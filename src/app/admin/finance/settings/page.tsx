import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import Link from "next/link";
import CurrencyInput from "@/components/admin/CurrencyInput";
import { saveFeeStructureAction } from "./actions";

export default async function FeeSettingsPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  await requireAdmin();
  const years = await prisma.academicYear.findMany();
  const structures = await prisma.feeStructure.findMany({ 
    include: { academicYear: true },
    orderBy: [{ classLevel: "asc" }, { term: "asc" }]
  });
  
  const classes = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

  // Group by class
  const grouped: Record<string, typeof structures> = {};
  structures.forEach(s => {
    if (!grouped[s.classLevel]) grouped[s.classLevel] = [];
    grouped[s.classLevel].push(s);
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Standard Fee Structure</h1>
          <p className="text-sm text-gray-500">Set the base fees for each class and term.</p>
        </div>
        <Link href="/admin/finance" className="text-sm font-semibold text-primary hover:underline">&larr; Back to Finance</Link>
      </div>

      {searchParams.error && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded-lg text-sm font-semibold">
          {searchParams.error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {/* LEFT: ADD FORM */}
        <div className="md:col-span-1">
          <form action={saveFeeStructureAction} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-primary mb-2">Add New Fee</h2>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Class</label>
              <select name="classLevel" required className="w-full rounded border p-2.5 text-sm">
                {classes.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Term</label>
              <input name="term" required placeholder="e.g. Term 1" className="w-full rounded border p-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Amount (UGX)</label>
              <CurrencyInput name="amount" required />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1">Academic Year</label>
              <select name="yearId" className="w-full rounded border p-2.5 text-sm">
                <option value="">Current Year</option>
                {years.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}
              </select>
            </div>
            <button type="submit" className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-bold text-white hover:bg-primary-dark transition shadow-sm">
              Save Fee Structure
            </button>
          </form>
        </div>

        {/* RIGHT: GROUPED DISPLAY */}
        <div className="md:col-span-2 space-y-4">
          {Object.entries(grouped).map(([className, fees]) => (
            <div key={className} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-4 py-2 border-b font-bold text-gray-800">{className}</div>
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-2">Term</th>
                    <th className="px-4 py-2">Year</th>
                    <th className="px-4 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {fees.map(f => (
                    <tr key={f.id}>
                      <td className="px-4 py-3 font-semibold">{f.term}</td>
                      <td className="px-4 py-3 text-gray-500">{f.academicYear?.name || "Current"}</td>
                      <td className="px-4 py-3 text-right font-bold text-primary">{f.amount.toLocaleString()} UGX</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          {structures.length === 0 && <p className="text-center text-gray-500 py-6 bg-white rounded-xl border">No standard fees set yet.</p>}
        </div>
      </div>
    </div>
  );
}