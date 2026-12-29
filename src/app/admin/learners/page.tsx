import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getPublicSettings } from "@/lib/settings";
import FilterBar from "@/components/admin/FilterBar";
import PrintMenu from "@/components/admin/PrintMenu";
import Pagination from "@/components/admin/Pagination";
import LearnerListClient from "./LearnerListClient";
import YearSelector from "@/components/admin/YearSelector";
import { Suspense } from "react";
import PendingApplications from "./PendingApplications";
import RejectedApplications from "./RejectedApplications";

export const dynamic = "force-dynamic";

export default async function LearnersListPage({
  searchParams,
}: {
  searchParams: { q?: string; class?: string; sex?: string; fees?: string; att?: string; date?: string; page?: string; year?: string; status?: string; view?: string };
}) {
  await requireAdmin();
  const settings = await getPublicSettings();
  const pendingCount = await prisma.admissionApplication.count({ where: { status: "PENDING", expiresAt: { gt: new Date() } } });
  const rejectedCount = await prisma.admissionApplication.count({ where: { status: "REJECTED" } });
  if (searchParams.view === "applications" || searchParams.view === "rejected") {
    const showingRejected = searchParams.view === "rejected";
    const applications = showingRejected
      ? await prisma.admissionApplication.findMany({
          where: { status: "REJECTED" },
          orderBy: { rejectedAt: "desc" },
          take: 200,
        })
      : await prisma.admissionApplication.findMany({
          where: { status: "PENDING", expiresAt: { gt: new Date() } },
          orderBy: { submittedAt: "desc" },
          take: 200,
        });
    return <div className="mx-auto w-full min-w-0 max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-serif text-2xl font-bold text-primary">Learner Admissions</h1><p className="mt-1 text-sm text-gray-500">Review, restore or permanently delete admission applications.</p></div>
        <Link href="/admin/learners" className="rounded-md border bg-white px-4 py-2 text-sm font-semibold">Learner Records</Link>
      </div>
      <div className="mb-5 flex flex-wrap gap-2 border-b pb-3">
        <Link href="/admin/learners?view=applications" aria-current={!showingRejected ? "page" : undefined} className={`rounded-lg px-4 py-2 text-sm font-semibold ${!showingRejected ? "bg-primary text-white" : "border bg-white text-slate-700"}`}>Pending Applications ({pendingCount})</Link>
        <Link href="/admin/learners?view=rejected" aria-current={showingRejected ? "page" : undefined} className={`rounded-lg px-4 py-2 text-sm font-semibold ${showingRejected ? "bg-red-700 text-white" : "border bg-white text-slate-700"}`}>Rejected Applications ({rejectedCount})</Link>
      </div>
      {showingRejected
        ? <RejectedApplications items={applications.map(item => ({ id: item.id, applicationNo: item.applicationNo, submittedAt: item.submittedAt.toISOString(), rejectedAt: item.rejectedAt?.toISOString() || null, rejectionReason: item.rejectionReason, data: item.data as Record<string,string> }))} />
        : <PendingApplications items={applications.map(item => ({ id: item.id, applicationNo: item.applicationNo, submittedAt: item.submittedAt.toISOString(), expiresAt: item.expiresAt.toISOString(), photoUrl: item.photoUrl, data: item.data as Record<string,string>, pdfVersion: item.pdfVersion }))} />}
    </div>;
  }

  try {
    const query = (searchParams.q || "").trim();
    const cls = searchParams.class || "";
    const sex = searchParams.sex || "";
    const fees = searchParams.fees || "";
    const att = searchParams.att || "";
    const dateStr = searchParams.date || "";
    const statusFilter = searchParams.status === undefined ? "ACTIVE" : searchParams.status;
    const requestedPage = Number.parseInt(searchParams.page || "1", 10);
    const currentPage = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const ITEMS_PER_PAGE = 15;

    const targetDate = dateStr ? new Date(dateStr) : new Date();
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const academicYears = await prisma.academicYear.findMany({ orderBy: { startDate: "desc" } });
    const currentYearStr = new Date().getFullYear().toString();
    const currentAcademicYear = academicYears.find((year) => year.isCurrent) || academicYears[0] || { id: "1", name: currentYearStr, isCurrent: true };
    const selectedYearStr = searchParams.year || currentAcademicYear.name;
    const isCurrentYear = selectedYearStr === currentAcademicYear.name || academicYears.length === 0;

    const printFilters = {
      q: query,
      class: cls,
      sex,
      fees,
      att,
      date: dateStr,
      status: statusFilter,
      year: selectedYearStr,
    };

    let learners: any[] = [];
    let totalFiltered = 0;

    if (isCurrentYear && fees !== "cleared" && fees !== "owing") {
      const where: any = {};
      if (query) {
        where.OR = [
          { firstName: { contains: query, mode: "insensitive" } },
          { middleName: { contains: query, mode: "insensitive" } },
          { lastName: { contains: query, mode: "insensitive" } },
          { admissionNo: { contains: query, mode: "insensitive" } },
        ];
      }
      if (cls) where.classLevel = cls;
      if (sex) where.sex = sex;
      if (statusFilter && statusFilter !== "ALL") where.status = statusFilter;

      if (att === "present") {
        where.OR = [
          ...(where.OR ? [where.OR] : []),
          { attendances: { some: { date: { gte: targetDate, lt: nextDay }, status: "PRESENT" } } },
          { gateLogs: { some: { timestamp: { gte: targetDate, lt: nextDay }, type: "ARRIVAL" } } },
        ];
      } else if (att === "absent") {
        where.attendances = { some: { date: { gte: targetDate, lt: nextDay }, status: "ABSENT" } };
      } else if (att === "left") {
        where.gateLogs = { some: { timestamp: { gte: targetDate, lt: nextDay }, type: "DEPARTURE" } };
      }

      const [count, pageLearners] = await Promise.all([
        prisma.learnerProfile.count({ where }),
        prisma.learnerProfile.findMany({
          where,
          include: {
            user: true,
            invoices: { include: { payments: true } },
            attendances: { where: { date: { gte: targetDate, lt: nextDay } } },
            gateLogs: { where: { timestamp: { gte: targetDate, lt: nextDay } } },
          },
          orderBy: { firstName: "asc" },
          skip: (currentPage - 1) * ITEMS_PER_PAGE,
          take: ITEMS_PER_PAGE,
        }),
      ]);
      totalFiltered = count;
      learners = pageLearners;
    } else {
      let allLearners: any[] = [];

      if (!isCurrentYear && academicYears.length > 0) {
        const yearRecord = await prisma.academicYear.findUnique({ where: { name: selectedYearStr } });
        if (yearRecord) {
          const enrollments = await prisma.enrollment.findMany({
            where: { academicYearId: yearRecord.id },
            include: {
              learner: {
                include: {
                  user: true,
                  invoices: { include: { payments: true } },
                  attendances: { where: { date: { gte: targetDate, lt: nextDay } } },
                  gateLogs: { where: { timestamp: { gte: targetDate, lt: nextDay } } },
                },
              },
            },
          });
          allLearners = enrollments.map((enrollment) => ({
            ...enrollment.learner,
            classLevel: enrollment.classLevel,
            stream: enrollment.stream,
            status: enrollment.status,
          }));
        }
      } else {
        const where: any = {};
        if (query) where.OR = [
          { firstName: { contains: query, mode: "insensitive" } },
          { middleName: { contains: query, mode: "insensitive" } },
          { lastName: { contains: query, mode: "insensitive" } },
          { admissionNo: { contains: query, mode: "insensitive" } },
        ];
        if (cls) where.classLevel = cls;
        if (sex) where.sex = sex;
        if (statusFilter && statusFilter !== "ALL") where.status = statusFilter;

        allLearners = await prisma.learnerProfile.findMany({
          where,
          include: {
            user: true,
            invoices: { include: { payments: true } },
            attendances: { where: { date: { gte: targetDate, lt: nextDay } } },
            gateLogs: { where: { timestamp: { gte: targetDate, lt: nextDay } } },
          },
          orderBy: { firstName: "asc" },
        });
      }

      if (fees === "cleared") {
        allLearners = allLearners.filter((learner) => {
          const billed = learner.invoices.reduce((sum: number, invoice: any) => sum + invoice.amount, 0);
          const paid = learner.invoices.reduce((sum: number, invoice: any) => sum + invoice.payments.reduce((paymentSum: number, payment: any) => paymentSum + payment.amount, 0), 0);
          return billed > 0 && billed <= paid;
        });
      } else if (fees === "owing") {
        allLearners = allLearners.filter((learner) => {
          const billed = learner.invoices.reduce((sum: number, invoice: any) => sum + invoice.amount, 0);
          const paid = learner.invoices.reduce((sum: number, invoice: any) => sum + invoice.payments.reduce((paymentSum: number, payment: any) => paymentSum + payment.amount, 0), 0);
          return billed > paid;
        });
      }

      if (att === "present") allLearners = allLearners.filter((learner) => learner.attendances?.some((attendance: any) => attendance.status === "PRESENT") || learner.gateLogs?.some((log: any) => log.type === "ARRIVAL"));
      if (att === "absent") allLearners = allLearners.filter((learner) => learner.attendances?.some((attendance: any) => attendance.status === "ABSENT"));
      if (att === "left") allLearners = allLearners.filter((learner) => learner.gateLogs?.some((log: any) => log.type === "DEPARTURE"));

      totalFiltered = allLearners.length;
      const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
      learners = allLearners.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }

    const totalPages = Math.ceil(totalFiltered / ITEMS_PER_PAGE);

    return (
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h1 className="break-words font-serif text-2xl font-bold text-primary">Learner Records</h1>
            <p className="mt-1 text-sm text-gray-500">{totalFiltered} learner(s) found</p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Link href="/admin/learners?view=applications" className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">Admissions · Pending ({pendingCount})</Link>
            <Link href="/admin/learners?view=rejected" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">Rejected ({rejectedCount})</Link>
            <YearSelector academicYears={academicYears} selectedYear={selectedYearStr} />
            <PrintMenu filters={printFilters} logoPath={settings.logo_path} motto={settings.motto} schoolName={settings.school_name} location={settings.location} phone={settings.phone} email={settings.email} />
            <Link href="/admin/learners/new" className="min-h-11 flex-1 rounded-md bg-gray-900 px-4 py-2 text-center text-sm font-semibold text-white shadow-sm transition hover:bg-black sm:flex-none">
              + Admit Learner
            </Link>
          </div>
        </div>

        <Suspense fallback={<div className="mb-6 p-4 text-center text-sm text-gray-500">Loading filters...</div>}>
          <FilterBar />
        </Suspense>
        <LearnerListClient learners={learners} motto={settings.motto} schoolName={settings.school_name} logoPath={settings.logo_path} location={settings.location} phone={settings.phone} email={settings.email} />
        <Pagination currentPage={currentPage} totalPages={totalPages} searchParams={searchParams} />
      </div>
    );
  } catch (error: any) {
    return (
      <div className="m-6 mx-auto max-w-2xl rounded-lg border border-red-200 bg-white p-8 shadow-sm">
        <h2 className="mb-2 text-xl font-bold text-red-600">Database Error Caught</h2>
        <pre className="overflow-auto whitespace-pre-wrap rounded border border-red-100 bg-red-50 p-4 text-xs text-red-800">{error.message}</pre>
      </div>
    );
  }
}
