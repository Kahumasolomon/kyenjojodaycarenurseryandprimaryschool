import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { createYearAction, setCurrentYearAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AcademicYearsPage() {
  await requireAdmin();
  const years = await prisma.academicYear.findMany({ orderBy: { name: "desc" } });

  return (
    <div className="max-w-4xl mx-auto grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <form action={createYearAction} className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 space-y-3">
          <h2 className="font-bold text-primary">Add Academic Year</h2>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Year Name (e.g. 2025)</label>
            <input name="name" required placeholder="2025" className="w-full rounded border p-2 text-sm" />
          </div>
          <button type="submit" className="w-full rounded-md bg-gray-900 px-4 py-2 text-sm font-bold text-white hover:bg-black transition">
            Create Year
          </button>
        </form>
      </div>

      <div className="md:col-span-2 space-y-4">
        <h1 className="font-serif text-2xl font-bold text-primary">Academic Years</h1>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Year</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {years.map((y) => (
                <tr key={y.id}>
                  <td className="px-4 py-3 font-bold text-gray-800">{y.name}</td>
                  <td className="px-4 py-3">
                    {y.isCurrent ? (
                      <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-bold">CURRENT</span>
                    ) : (
                      <span className="text-gray-400 text-xs">Inactive</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {!y.isCurrent && (
                      <form action={setCurrentYearAction}>
                        <input type="hidden" name="id" value={y.id} />
                        <button type="submit" className="text-xs font-bold text-blue-600 hover:underline">Set as Current</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
              {years.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-500">No academic years created yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}