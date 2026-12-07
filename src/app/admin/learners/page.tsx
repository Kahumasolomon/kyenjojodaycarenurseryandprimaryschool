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

  try {
    const query = searchParams.q || "";
    const cls = searchParams.class || "";
    const sex = searchParams.sex || "";
    const fees = searchParams.fees || "";
    const att = searchParams.att || "";
    const dateStr = searchParams.date || "";
    
    const statusFilter = searchParams.status === undefined ? "ACTIVE" : searchParams.status;
    const currentPage = parseInt(searchParams.page || "1", 10);
    const ITEMS_PER_PAGE = 15;

    const targetDate = dateStr ? new Date(dateStr) : new Date();
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    let academicYears: any[] = [];
    try {
      academicYears = await prisma.academicYear.findMany({ orderBy: { name: "desc" } });
    } catch (err) {
      console.error("Failed to fetch academicYears", err);
    }

    const currentYearStr = new Date().getFullYear().toString();
    const currentAcademicYear = academicYears.find(y => y.isCurrent) || academicYears[0] || { id: "1", name: currentYearStr, isCurrent: true };
    const selectedYearStr = searchParams.year || currentAcademicYear.name;

    let allLearners: any[] = [];

    if (selectedYearStr !== currentAcademicYear.name && academicYears.length > 0) {
      const yearRecord = await prisma.academicYear.findUnique({ where: { name: selectedYearStr } });
      if (yearRecord) {
        const enrollments = await prisma.enrollment.findMany({
          where: { academicYearId: yearRecord.id },
          include: {
            learner: {
              include: { user: true, invoices: { include: { payments: true } }, attendances: { where: { date: targetDate } }, gateLogs: { where: { timestamp: { gte: targetDate, lt: nextDay } } } }
            }
          }
        });
        allLearners = enrollments.map(e => ({ ...e.learner, classLevel: e.classLevel, stream: e.stream, status: e.status }));
      }
    } else {
      const where: any = {};
      if (query) where.OR = [{ firstName: { contains: query, mode: "insensitive" } }, { lastName: { contains: query, mode: "insensitive" } }, { admissionNo: { contains: query, mode: "insensitive" } }];
      if (cls) where.classLevel = cls;
      if (sex) where.sex = sex;
      if (statusFilter && statusFilter !== "ALL") where.status = statusFilter;

      allLearners = await prisma.learnerProfile.findMany({
        where,
        include: { user: true, invoices: { include: { payments: true } }, attendances: { where: { date: targetDate } }, gateLogs: { where: { timestamp: { gte: targetDate, lt: nextDay } } } },
        orderBy: { firstName: "asc" },
      });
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

    if (att === "present") allLearners = allLearners.filter((l) => l.attendances?.some((a: any) => a.status === "PRESENT") || l.gateLogs?.some((g: any) => g.type === "ARRIVAL"));
    if (att === "absent") allLearners = allLearners.filter((l) => l.attendances?.some((a: any) => a.status === "ABSENT"));
    if (att === "left") allLearners = allLearners.filter((l) => l.gateLogs?.some((g: any) => g.type === "DEPARTURE"));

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
            <div className="flex items-center gap-2 bg-white border-2 border-gray-300 rounded-md px-3 py-1.5 shadow-sm">
              <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              <select 
                defaultValue={selectedYearStr}
                onChange={(e) => {
                  const params = new URLSearchParams(searchParams as any);
                  params.set("year", e.target.value);
                  window.location.href = `/admin/learners?${params.toString()}`;
                }}
                className="text-sm font-bold text-gray-800 outline-none bg-transparent cursor-pointer"
              >
                {academicYears.length === 0 && <option value={currentYearStr}>{currentYearStr} (Current)</option>}
                {academicYears.map(y => <option key={y.id} value={y.name}>{y.name} {y.isCurrent ? "(Current)" : ""}</option>)}
              </select>
            </div>
            
            <PrintMenu learners={allLearners} />
            <Link href="/admin/learners/new" className="flex-1 sm:flex-none text-center rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black transition shadow-sm">
              + Admit Learner
            </Link>
          </div>
        </div>

        <Suspense fallback={<div className="p-4 text-center text-gray-500 text-sm mb-6">Loading filters...</div>}>
          <FilterBar />
        </Suspense>

        <LearnerListClient learners={learners} />
        <Pagination currentPage={currentPage} totalPages={totalPages} searchParams={searchParams} />
      </div>
    );
  } catch (error: any) {
    // THIS WILL SHOW THE EXACT ERROR ON THE SCREEN INSTEAD OF CRASHING
    return (
      <div className="p-8 max-w-2xl mx-auto bg-white border border-red-200 rounded-lg m-6 shadow-sm">
        <h2 className="text-xl font-bold text-red-600 mb-2">Database Error Caught</h2>
        <p className="text-sm text-gray-700 mb-4">The server crashed while loading this page. Here is the exact reason:</p>
        <pre className="bg-red-50 text-red-800 p-4 rounded text-xs overflow-auto whitespace-pre-wrap border border-red-100">
          {error.message}
        </pre>
        <p className="mt-4 text-sm text-gray-600">
          <strong>What to do:</strong> Take a screenshot of this page or copy the red text above and send it to me. This will tell us exactly which table or column is missing.
        </p>
      </div>
    );
  }
}