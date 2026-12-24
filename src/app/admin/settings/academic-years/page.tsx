import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { Fragment } from "react";
import { createYearAction, setCurrentYearAction, updateAcademicTermAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AcademicYearsPage({ searchParams }: { searchParams?: { error?: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const teacher = user.role === "TEACHER" ? await prisma.teacherProfile.findUnique({ where: { userId: user.id }, select: { isHeadTeacher: true } }) : null;
  if (user.role !== "ADMIN" && !teacher?.isHeadTeacher) redirect("/login");
  const years = await prisma.academicYear.findMany({ include: { terms: { orderBy: { termNumber: "asc" } } }, orderBy: { name: "desc" } });

  return (
    <div className="max-w-5xl mx-auto grid gap-6 md:grid-cols-3">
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
        <h1 className="font-serif text-2xl font-bold text-primary">Academic Years & Terms</h1>
        <p className="text-sm text-gray-600">Each academic year has three shared terms. Admin and the Head Teacher manage dates and status. Term 3 can only be completed after all active classes with a Class Teacher have submitted their results.</p>
        {searchParams?.error && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{searchParams.error === "class-results-pending" ? "Term 3 cannot be completed until every active class with a Class Teacher submits complete results." : searchParams.error === "complete-previous-terms" ? "Complete the previous term before activating or completing this term." : searchParams.error === "dates-required" ? "Enter both start and end dates before activating or completing a term." : searchParams.error === "activate-before-completing" ? "Set the term to Active before marking it Completed." : searchParams.error === "completed-term-locked" ? "A completed term cannot be reopened from this screen." : "The term update could not be saved. Check the dates and status, then try again."}</p>}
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
                <Fragment key={y.id}>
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
                        <p className="text-xs text-slate-500 sm:col-span-4">Status: {term.status.replaceAll("_", " ")}{term.completedAt ? " · Completed " + term.completedAt.toLocaleDateString("en-GB") : ""}</p>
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
  );
}