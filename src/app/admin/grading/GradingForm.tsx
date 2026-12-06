import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import GradingForm from "@/components/admin/GradingForm";
import { createGradeAction, deleteGradeAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function GradingPage() {
  await requireAdmin();
  // Order by maxScore descending so highest grades show first
  const grades = await prisma.gradingScale.findMany({ orderBy: { maxScore: "desc" } });

  return (
    <div className="max-w-4xl mx-auto grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <GradingForm action={createGradeAction} />
      </div>
      
      <div className="md:col-span-2 space-y-4">
        <h1 className="font-serif text-2xl font-bold text-primary">Grading System Setup</h1>
        <div className="bg-white rounded border border-gray-200 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Score Range</th>
                <th className="px-4 py-3">Grade</th>
                <th className="px-4 py-3">Comment</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {grades.map(g => (
                <tr key={g.id}>
                  <td className="px-4 py-3 font-semibold">{g.minScore} - {g.maxScore}</td>
                  <td className="px-4 py-3 font-bold text-primary">{g.grade}</td>
                  <td className="px-4 py-3 text-gray-600">{g.comment || "-"}</td>
                  <td className="px-4 py-3 text-right">
                    <form action={deleteGradeAction} className="inline">
                      <input type="hidden" name="id" value={g.id} />
                      <button type="submit" className="text-xs text-red-600 underline">Delete</button>
                    </form>
                  </td>
                </tr>
              ))}
              {grades.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No grading bands configured yet. The system will use default percentages.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}