import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { Fragment } from "react";
import { createYearAction, setCurrentYearAction, updateAcademicTermAction, updateAcademicYearDatesAction } from "./actions";
import { getCurrentAcademicTerm } from "@/lib/academic-terms";

export const dynamic = "force-dynamic";

export default async function AcademicYearsPage({ searchParams }: { searchParams?: { error?: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const teacher = user.role === "TEACHER" ? await prisma.teacherProfile.findUnique({ where: { userId: user.id }, select: { isHeadTeacher: true } }) : null;
  if (user.role !== "ADMIN" && !teacher?.isHeadTeacher) redirect("/login");
  const years = await prisma.academicYear.findMany({ include: { terms: { orderBy: { termNumber: "asc" } } }, orderBy: { startDate: "desc" } });
  const currentTerm = await getCurrentAcademicTerm();

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600">School calendar</p>
        <h1 className="mt-1 font-serif text-2xl font-bold text-primary">Academic Years & Terms</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-600">Each academic year has three shared terms. Set the school-year boundaries first, then configure each term's dates. Year labels are generated from the selected dates. Term 3 can only be completed after all active classes with a Class Teacher have submitted their results.</p>
      </header>
      <div className="grid gap-5 md:grid-cols-3">
      <div className="md:col-span-1">
        <form action={createYearAction} className="space-y-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
          <h2 className="font-bold text-primary">Add Academic Year</h2>
          <p className="text-xs text-gray-500">Choose the school's opening and closing dates. The year label is generated automatically.</p>
          <label className="block text-xs font-semibold text-gray-600">Academic year start<input type="date" name="startDate" required className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></label>
          <label className="block text-xs font-semibold text-gray-600">Academic year end<input type="date" name="endDate" required className="mt-1 w-full rounded border p-2 text-sm" /></label>
          <button type="submit" className="min-h-11 w-full rounded-xl bg-gray-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-black">
            Create Academic Year
          </button>
        </form>
      </div>

      <div className="min-w-0 space-y-4 md:col-span-2">
        {searchParams?.error && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{({
          "class-results-pending":"Term 3 cannot be completed until every active class with a Class Teacher submits complete results.",
          "complete-previous-terms":"Complete the previous term before activating or completing this term.",
          "dates-required":"Enter both start and end dates before activating or completing a term.",
          "activate-before-completing":"Set the term to Active before marking it Completed.",
          "completed-term-locked":"A completed term cannot be reopened from this screen.",
          "invalid-year-dates":"Enter a valid academic-year start and end date.",
          "academic-year-overlap":"These dates overlap another academic year.",
          "academic-year-exists":"An academic year with this generated label already exists.",
          "term-outside-year":"Term dates must fall within the academic-year boundaries.",
          "term-overlap":"Term dates cannot overlap another term in the same academic year.",
          "term-order":"Term dates must follow Term 1, Term 2 and Term 3 in order.",
          "year-not-found":"The academic year could not be found.",
          "year-dates-required":"Set the academic-year start and end dates before activating a term or switching the current year."
        } as Record<string,string>)[searchParams.error] || "The calendar update could not be saved. Check the dates and try again."}</p>}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto overscroll-x-contain">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Year</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {years.map((y) => (
                <Fragment key={y.id}>
                <tr key={y.id}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-gray-800">{y.name}</div>
                    <form action={updateAcademicYearDatesAction} className="mt-2 grid gap-2 sm:grid-cols-2">
                      <input type="hidden" name="yearId" value={y.id} />
                      <label className="text-[11px] font-medium text-gray-500">Year starts<input type="date" name="startDate" required defaultValue={y.startDate ? y.startDate.toISOString().slice(0,10) : ""} className="mt-1 min-h-9 w-full rounded border px-2 text-xs" /></label>
                      <label className="text-[11px] font-medium text-gray-500">Year ends<input type="date" name="endDate" required defaultValue={y.endDate ? y.endDate.toISOString().slice(0,10) : ""} className="mt-1 min-h-9 w-full rounded border px-2 text-xs" /></label>
                      <button className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold sm:col-span-2">Save year dates</button>
                    </form>
                  </td>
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
                {y.terms.map((term) => (
                  <tr key={term.id}>
                    <td colSpan={3} className="px-4 py-3">
                      <form action={updateAcademicTermAction} className="grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-4">
                        <input type="hidden" name="termId" value={term.id} />
                        <div className="self-center text-sm font-semibold text-slate-800">{term.name}</div>
                        <label className="text-xs text-slate-600">Start date<input type="date" name="startDate" defaultValue={term.startDate ? term.startDate.toISOString().slice(0, 10) : ""} className="mt-1 min-h-10 w-full rounded border px-2 text-sm" /></label>
                        <label className="text-xs text-slate-600">End date<input type="date" name="endDate" defaultValue={term.endDate ? term.endDate.toISOString().slice(0, 10) : ""} className="mt-1 min-h-10 w-full rounded border px-2 text-sm" /></label>
                        <div className="flex gap-2">
                          {term.status === "COMPLETED" ? <><input type="hidden" name="status" value="COMPLETED" /><span className="flex min-h-10 flex-1 items-center rounded border bg-slate-100 px-2 text-xs font-semibold text-slate-600">Completed · locked</span></> : (
                            <select name="status" defaultValue={term.status} className="min-h-10 min-w-0 flex-1 rounded border px-2 text-xs">
                              <option value="UPCOMING">Upcoming</option><option value="ACTIVE">Active</option><option value="COMPLETED">Completed</option>
                            </select>
                          )}
                          <button className="rounded bg-slate-900 px-3 text-xs font-semibold text-white">Save</button>
                        </div>
                        <p className="text-xs text-slate-500 sm:col-span-4">Status: {term.status === "COMPLETED" ? "COMPLETED" : term.id === currentTerm?.id ? "ACTIVE · determined by calendar dates" : term.status.replaceAll("_", " ")}{term.completedAt ? " · Completed " + term.completedAt.toLocaleDateString("en-GB") : ""}</p>
                      </form>
                    </td>
                  </tr>
                ))}
                </Fragment>
              ))}
              {years.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-500">No academic years created yet.</td></tr>
              )}
            </tbody>
          </table>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}