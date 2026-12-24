import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function ReportsIndexPage() {
  await requireAdmin();
  const learners = await prisma.learnerProfile.findMany({ orderBy: { firstName: "asc" } });

  return (
    <main id="main">
      <PageHeader title="Report Cards" description="Generate and print report cards for learners." />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-primary">Select a Learner</h2>
          <Link href="/reports/blank" className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            View Blank Template
          </Link>
        </div>

        <div className="space-y-2 sm:hidden">
          {learners.map((l) => (
            <details key={l.id} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
              <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-900">{l.firstName} {l.lastName}</span><span className="mt-0.5 block text-xs text-slate-500">{l.admissionNo} · {l.classLevel}</span></span><span aria-hidden="true" className="text-slate-400">⌄</span>
              </summary>
              <Link href={`/reports/${l.id}`} className="mt-2 inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-primary px-3 text-sm font-semibold text-white hover:bg-primary-dark">View Report Card</Link>
            </details>
          ))}
          {learners.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-5 text-center text-sm text-slate-500">No learner records are available.</p>}
        </div>

        <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:block">
          <div className="overflow-x-auto overscroll-x-contain">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Adm No</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {learners.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-medium text-primary">{l.admissionNo}</td>
                  <td className="px-4 py-3">{l.firstName} {l.lastName}</td>
                  <td className="px-4 py-3">{l.classLevel}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/reports/${l.id}`} className="rounded bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark">
                      View Report
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          {learners.length === 0 && <p className="p-6 text-center text-sm text-gray-500">No learner records are available.</p>}
        </div>
      </div>
    </main>
  );
}