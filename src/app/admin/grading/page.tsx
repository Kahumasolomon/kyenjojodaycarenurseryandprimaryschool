import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import GradingForm from "@/components/admin/GradingForm";
import { createGradeAction, deleteGradeAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function GradingPage() {
  await requireAdmin();
  const grades = await prisma.gradingScale.findMany({ orderBy: [{ classGroup: "asc" }, { maxScore: "desc" }] });
  const coverage = ["EARLY_YEARS", "PRIMARY"].map((classGroup) => {
    const bands = grades.filter((item) => item.classGroup === classGroup).sort((a, b) => a.minScore - b.minScore);
    let next = 0;
    const gaps: string[] = [];
    for (const band of bands) {
      if (band.minScore > next) gaps.push(`${next}–${band.minScore - 1}`);
      next = Math.max(next, band.maxScore + 1);
    }
    if (next <= 100) gaps.push(`${next}–100`);
    return { classGroup, configured: bands.length, gaps };
  });

  return (
    <div className="max-w-4xl mx-auto grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <GradingForm action={createGradeAction} />
      </div>
      
      <div className="md:col-span-2 space-y-4">
        <h1 className="font-serif text-2xl font-bold text-primary">Grading System Setup</h1>
        <p className="text-sm text-gray-600">Configure separate score bands for Day Care–Top Class and P1–P7. Enter the school-approved D1–F9 boundaries for P1–P7; the system does not guess them. Score ranges must not overlap.</p>
        <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">{coverage.map((item) => <p key={item.classGroup}><strong>{item.classGroup === "PRIMARY" ? "P1–P7" : "Day Care–Top Class"}:</strong> {item.configured === 0 ? "No grading bands configured." : item.gaps.length ? `Missing score ranges: ${item.gaps.join(", ")}.` : "Score coverage is complete from 0 to 100."}</p>)}</div>
        <div className="bg-white rounded border border-gray-200 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Class group</th>
                <th className="px-4 py-3">Score Range</th>
                <th className="px-4 py-3">Grade</th>
                <th className="px-4 py-3">Comment</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {grades.map(g => (
                <tr key={g.id}>
                  <td className="px-4 py-3 text-xs">{g.classGroup === "PRIMARY" ? "P1–P7" : "Day Care–Top Class"}</td>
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
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">No grading bands configured yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}