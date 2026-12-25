import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { saveTermScheduleAction, initializeCurrentYearEnrollmentsAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TermInvoiceSchedulesPage() {
  await requireAdmin();
  const [years, terms, schedules] = await Promise.all([
    prisma.academicYear.findMany({ orderBy: { name: "desc" } }),
    prisma.academicTerm.findMany({ include: { academicYear: { select: { name: true } } }, orderBy: [{ academicYear: { name: "desc" } }, { termNumber: "asc" }] }),
    prisma.termInvoiceSchedule.findMany({
      include: { academicYear: { select: { name: true } } },
      orderBy: [{ invoiceDate: "asc" }, { term: "asc" }],
    }),
  ]);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Term Invoice Schedule</h1>
          <p className="mt-1 text-sm text-gray-600">Set the date when full-term invoices should be generated automatically.</p>
        </div>
        <Link href="/admin/finance" className="inline-flex min-h-10 shrink-0 items-center rounded-lg border px-3 py-2 text-sm font-semibold">Back to Finance</Link>
      </div>

      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-bold">Add or update a term date</h2>
        <form action={saveTermScheduleAction} className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm font-semibold text-gray-700 sm:col-span-2">
            Academic year and term
            <select name="academicTermId" required className="mt-1 min-h-11 w-full rounded-lg border px-3 py-2.5 font-normal">
              <option value="">Select configured term</option>
              {terms.map((term) => <option key={term.id} value={term.id}>{term.academicYear.name} · {term.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-gray-700">
            Invoice generation date
            <input name="invoiceDate" type="date" required className="mt-1 w-full rounded border p-2.5 font-normal" />
          </label>
          <div className="sm:col-span-3">
            <button type="submit" className="min-h-11 w-full rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 sm:w-auto">Save schedule</button>
          </div>
        </form>
      </section>

      <details className="rounded-xl border border-amber-200 bg-amber-50">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-bold text-amber-950 [&::-webkit-details-marker]:hidden">
          <span>Existing learner enrollment setup</span>
          <span className="shrink-0 rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold text-amber-800">One-time setup · Expand</span>
        </summary>
        <div className="border-t border-amber-200 px-4 py-4">
          <p className="text-sm text-amber-800">Older learner records may not yet have a year-specific enrollment. This one-time action adds missing enrollments for active learners in the year marked as current, using each learner's current class. Existing enrollments are left unchanged.</p>
          <form action={initializeCurrentYearEnrollmentsAction} className="mt-3 flex flex-wrap items-end gap-3">
            <label className="w-full text-sm font-semibold text-amber-900 sm:w-auto">
              Current academic year
              <select name="academicYearId" required className="mt-1 block min-h-11 w-full rounded-lg border border-amber-300 bg-white px-3 py-2.5 font-normal sm:min-w-56">
                <option value="">Select current year</option>
                {years.filter((year) => year.isCurrent).map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
              </select>
            </label>
            <button type="submit" className="min-h-11 w-full rounded-lg bg-amber-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-800 sm:w-auto">Initialize missing enrollments</button>
          </form>
        </div>
      </details>

      <section className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <div className="border-b px-5 py-4"><h2 className="font-bold">Configured term dates</h2></div>
        {schedules.length === 0 ? (
          <p className="p-5 text-sm text-gray-600">No term dates configured yet. Automatic invoicing will not run until a date is added.</p>
        ) : (
          <div className="divide-y">
            {schedules.map((schedule) => (
              <div key={schedule.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="font-semibold">{schedule.academicYear.name} · {schedule.term}</p>
                  <p className="text-sm text-gray-600">Due: {schedule.invoiceDate.toLocaleDateString("en-UG", { timeZone: "Africa/Kampala" })}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${schedule.generatedAt ? "bg-green-100 text-green-700" : schedule.enabled ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-600"}`}>
                  {schedule.generatedAt ? "Generated" : schedule.enabled ? "Pending" : "Disabled"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
      <p className="text-xs text-gray-500">The scheduler checks dates daily using East Africa Time (Africa/Kampala). A term is generated once; updating its date resets its generated status.</p>
    </main>
  );
}
