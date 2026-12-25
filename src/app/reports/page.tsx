import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import PageHeader from "@/components/PageHeader";
import LearnerReportSelector from "./LearnerReportSelector";

export const dynamic = "force-dynamic";

export default async function ReportsIndexPage() {
  await requireAdmin();
  const learners = await prisma.learnerProfile.findMany({
    select: { id: true, firstName: true, lastName: true, admissionNo: true, classLevel: true },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });

  return (
    <main id="main">
      <PageHeader title="Report Cards" description="Search for a learner, filter by class, then generate or print the report card." />
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-primary">Select a Learner</h2>
          <Link href="/reports/blank" className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            View Blank Template
          </Link>
        </div>
        <LearnerReportSelector learners={learners} />
      </div>
    </main>
  );
}
