import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import LearnerReportSelector from "./LearnerReportSelector";

export const dynamic = "force-dynamic";

export default async function ReportsIndexPage() {
  await requireAdmin();
  const learners = await prisma.learnerProfile.findMany({
    select: { id: true, firstName: true, lastName: true, admissionNo: true, classLevel: true },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });
  const classCount = new Set(learners.map((learner) => learner.classLevel).filter(Boolean)).size;

  return (
    <main id="main" className="min-w-0">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-950 via-indigo-800 to-blue-700 text-white shadow-sm">
        <div className="relative px-4 py-6 sm:px-6 sm:py-8">
          <div className="pointer-events-none absolute -right-8 -top-12 h-48 w-48 rounded-full border-[22px] border-white/10" />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-200">School academics · Administration</p>
              <h1 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">Report Cards</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-indigo-100">Find a learner, choose their class, and open the correct report card for the selected academic period.</p>
            </div>
            <Link href="/admin" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20">
              <span aria-hidden="true">←</span> Admin dashboard
            </Link>
          </div>
          <div className="relative mt-6 grid grid-cols-2 gap-3 sm:max-w-lg">
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm"><p className="text-xs text-indigo-100">Registered learners</p><p className="mt-1 text-2xl font-bold tabular-nums">{learners.length}</p></div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm"><p className="text-xs text-indigo-100">Classes represented</p><p className="mt-1 text-2xl font-bold tabular-nums">{classCount}</p></div>
          </div>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-bold text-slate-900">Choose a learner</h2><p className="mt-1 text-sm text-slate-500">Search by name or admission number, or filter by class.</p></div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/exams/marks" className="inline-flex min-h-10 items-center rounded-xl border border-indigo-200 bg-white px-3 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50">Manage marks</Link>
          <Link href="/reports/blank" className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">Blank report template</Link>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
        <LearnerReportSelector learners={learners} />
      </div>
    </main>
  );
}
