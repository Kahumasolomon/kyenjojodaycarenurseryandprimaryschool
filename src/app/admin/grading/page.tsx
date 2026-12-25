import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import GradingForm from "@/components/admin/GradingForm";
import GradingBandRow from "@/components/admin/GradingBandRow";
import { createGradeAction } from "./actions";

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
    <div className="mx-auto grid w-full max-w-5xl gap-5 px-3 py-4 sm:gap-6 sm:px-5 sm:py-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <GradingForm action={createGradeAction} />
      </div>
      <div className="space-y-4 md:col-span-2">
        <h1 className="break-words font-serif text-2xl font-bold text-primary">Grading System Setup</h1>
        <p className="text-sm leading-relaxed text-gray-600">Manage separate grading bands for Day Care–Top Class and P1–P7. Use the school-approved PLE boundaries for P1–P7. Every addition, edit or deletion requires the active Admin's password.</p>
        <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {coverage.map((item) => <p key={item.classGroup}><strong>{item.classGroup === "PRIMARY" ? "P1–P7" : "Day Care–Top Class"}:</strong> {item.configured === 0 ? "No grading bands configured." : item.gaps.length ? `Missing score ranges: ${item.gaps.join(", ")}.` : "Score coverage is complete from 0 to 100."}</p>)}
        </div>
        <div className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="hidden grid-cols-5 gap-3 border-b bg-gray-50 px-4 py-3 text-xs font-semibold uppercase text-gray-600 sm:grid">
            <span>Class group</span><span>Score range</span><span>Grade</span><span>Comment</span><span className="text-right">Manage</span>
          </div>
          <div className="divide-y divide-gray-200">
            {grades.map((band) => <GradingBandRow key={band.id} band={band} />)}
            {grades.length === 0 && <p className="px-4 py-8 text-center text-sm text-gray-500">No grading bands configured yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
