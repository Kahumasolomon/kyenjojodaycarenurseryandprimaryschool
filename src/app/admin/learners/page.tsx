import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import FilterBar from "@/components/admin/FilterBar";
import PrintMenu from "@/components/admin/PrintMenu";
import Pagination from "@/components/admin/Pagination";
import LearnerListClient from "./LearnerListClient";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export default async function LearnersListPage({
  searchParams,
}: {
  searchParams: { q?: string; class?: string; sex?: string; fees?: string; att?: string; date?: string; page?: string; year?: string; status?: string };
}) {
  await requireAdmin();

  const query = searchParams.q || "";
  const cls = searchParams.class || "";
  const sex = searchParams.sex || "";
  const fees = searchParams.fees || "";
  const att = searchParams.att || "";
  const dateStr = searchParams.date || "";
  const yearFilter = searchParams.year || "";
  
  // Default to ACTIVE, but if "ALL" is selected, show everything.
  const statusFilter = searchParams.status === undefined ? "ACTIVE" : searchParams.status;
  
  const currentPage = parseInt(searchParams.page || "1", 10);
  const ITEMS_PER_PAGE = 15;

  const targetDate = dateStr ? new Date(dateStr) : new Date();
  targetDate.setHours(0, 0, 0, 0);
  const nextDay = new Date(targetDate);
  nextDay.setDate(nextDay.getDate() + 1);

  const where: any = {};
  if (query) {
    where.OR = [
      { firstName: { contains: query, mode: "insensitive" } },
      { lastName: { contains: query, mode: "insensitive" } },
      { admissionNo: { contains: query, mode: "insensitive" } },
    ];
  }
  if (cls) where.classLevel = cls;
  if (sex) where.sex = sex;
  
  if (statusFilter && statusFilter !== "ALL") {
    where.status = statusFilter;
  }

  let allLearners: any[] = [];
  let years: any[] = [];

  try {
    // 1. Fetch Learners Safely
    allLearners = await prisma.learnerProfile.findMany({
      where,
      include: {
        user: true,
        invoices: { include: { payments: true } },
        attendances: { where: { date: targetDate } },
        gateLogs: { where: { timestamp: { gte: targetDate, lt: nextDay } } },
      },
      orderBy: { firstName: "asc" },
    });

    // 2. Fetch Academic Years Safely (Prevents crash if table is missing)
    years = await prisma.academicYear.findMany({ orderBy: { name: "desc" } });

  } catch (error) {
    console.error("Database Error:", error);
    return (
      <div className="p-10 text-center bg-white rounded-lg border border-red-200 m-6 max-w-2xl mx-auto">
        <h2 className="text-xl font-bold text-red-600 mb-2">Database Error</h2>
        <p className="text-sm text-gray-700">
          The system could not load learners. This usually means the database is missing the latest tables (like AcademicYear).
          <br /><br />
          <strong>Fix:</strong> Go to your Command Prompt and run <code className="bg-gray-100 px-1">pnpm db:push</code> again, then refresh this page.
        </p>
      </div>
    );
  }

  if (yearFilter) {
    const enrollments = await prisma.enrollment.findMany({
      where: { academicYear: { name: yearFilter } },
    });
    const enrolledLearnerIds = enrollments.map(e => e.learnerId);
    allLearners = allLearners.filter(l => enrolledLearnerIds.includes(l.id));
  }

  if (fees === "cleared") {
    allLearners = allLearners.filter((l) => {
      const billed = l.invoices.reduce((sum: number, inv: any) => sum + inv.amount, 0);
      const paid = l.invoices.reduce((sum: number, inv: any) => sum + inv.payments.reduce((s: number, p: any) => s + p.amount, 0), 0);
      return billed > 0 && billed <= paid;
    });
  } else if (fees === "owing") {
    allLearners = allLearners.filter((l) => {
      const billed = l.invoices.reduce((sum: number, inv: any) => sum + inv.amount, 0);
      const paid = l.invoices.reduce((sum: number, inv: any) => sum + inv.payments.reduce((s: number, p: any) => s + p.amount, 0), 0);
      return billed > paid;
    });
  }

  if (att === "present") allLearners = allLearners.filter((l) => l.attendances.some((a: any) => a.status === "PRESENT") || l.gateLogs.some((g: any) => g.type === "ARRIVAL"));
  if (att === "absent") allLearners = allLearners.filter((l) => l.attendances.some((a: any) => a.status === "ABSENT"));
  if (att === "left") allLearners = allLearners.filter((l) => l.gateLogs.some((g: any) => g.type === "DEPARTURE"));

  const totalFiltered = allLearners.length;
  const totalPages = Math.ceil(totalFiltered / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const learners = allLearners.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Learner Records</h1>
          <p className="text-sm text-gray-500 mt-1">{totalFiltered} learner(s) found</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-md px-3 py-1.5">
            <span className="text-xs font-semibold text-gray-500">Year:</span>
            <select 
              defaultValue={yearFilter}
              onChange={(e) => {
                const params = new URLSearchParams(searchParams as any);
                if (e.target.value) params.set("year", e.target.value);
                else params.delete("year");
                window.location.href = `/admin/learners?${params.toString()}`;
              }}
              className="text-sm font-semibold text-gray-800 outline-none bg-transparent cursor-pointer"
            >
              <option value="">Current / All</option>
              {years.map(y => <option key={y.id} value={y.name}>{y.name}</option>)}
            </select>
          </div>
          <PrintMenu learners={allLearners} />
          <Link href="/admin/learners/new" className="flex-1 sm:flex-none text-center rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black transition shadow-sm">
            + Admit Learner
          </Link>
        </div>
      </div>

      {/* SUSPENSE BOUNDARY TO PREVENT SEARCHPARAMS CRASH */}
      <Suspense fallback={<div className="p-4 text-center text-gray-500 text-sm mb-6">Loading filters...</div>}>
        <FilterBar />
      </Suspense>

      <LearnerListClient learners={learners} />
      
      <Pagination currentPage={currentPage} totalPages={totalPages} searchParams={searchParams} />
    </div>
  );
}