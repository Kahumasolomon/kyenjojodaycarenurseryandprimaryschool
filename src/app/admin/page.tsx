import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getCurrentAcademicTerm } from "@/lib/academic-terms";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const admin = await requireAdmin();

  // Fetch Dashboard Statistics in parallel
  const [
    totalLearners,
    totalTeachers,
    totalCollected,
    openComplaints,
    recentGateLogs,
  ] = await Promise.all([
    prisma.learnerProfile.count(),
    prisma.user.count({ where: { role: "TEACHER" } }),
    prisma.feePayment.aggregate({ _sum: { amount: true } }),
    prisma.complaint.count({ where: { status: "OPEN" } }),
    prisma.gateLog.findMany({
      take: 5,
      orderBy: { timestamp: "desc" },
      include: { learner: true },
    }),
  ]);

  const totalFees = totalCollected._sum.amount || 0;
  const currentAcademicYear = await prisma.academicYear.findFirst({ where: { isCurrent: true }, select: { id: true, name: true } });
  const activeTerm = currentAcademicYear ? await getCurrentAcademicTerm(currentAcademicYear.id) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      
      {/* WELCOME HEADER */}
      <div>
        <h1 className="text-xl font-bold text-gray-800 sm:text-2xl">Welcome back, {admin.name}</h1>
        <p className="text-sm text-gray-500 mt-1">Here is what is happening at Kyenjojo Daycare today.</p>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-950"><span className="font-semibold">Current academic period:</span> {currentAcademicYear ? currentAcademicYear.name + (activeTerm ? " · " + activeTerm.name : " · No active term set") : "No current academic year set"} <Link href="/admin/settings/academic-years" className="font-semibold underline">Manage terms</Link></div>

      {/* STATS GRID */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        
        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4">
          <div className="h-10 w-10 rounded-full bg-blue-100 text-primary flex items-center justify-center shrink-0">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Learners</p>
            <p className="text-2xl font-bold text-gray-800">{totalLearners}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-fuchsia-100 text-accent">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Teachers</p>
            <p className="text-2xl font-bold text-gray-800">{totalTeachers}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Fees Collected</p>
            <p className="break-words text-xl font-bold tabular-nums text-gray-800 sm:text-2xl">{totalFees.toLocaleString()} <span className="text-sm font-normal text-gray-500">UGX</span></p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Open Complaints</p>
            <p className="text-2xl font-bold text-gray-800">{openComplaints}</p>
          </div>
        </div>

      </div>

      {/* QUICK ACTIONS & RECENT ACTIVITY */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
        
        {/* QUICK ACTIONS */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link href="/admin/learners/new" className="group flex min-h-24 flex-col items-center justify-center rounded-xl border border-gray-100 bg-gray-50 p-3 text-center transition hover:bg-blue-50 sm:min-h-28">
              <svg className="w-6 h-6 text-primary mb-2 group-hover:scale-110 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
              <span className="text-xs font-bold text-gray-700">Admit Learner</span>
            </Link>
            
            <Link href="/admin/gate" className="group flex min-h-24 flex-col items-center justify-center rounded-xl border border-gray-100 bg-gray-50 p-3 text-center transition hover:bg-blue-50 sm:min-h-28">
              <svg className="w-6 h-6 text-accent mb-2 group-hover:scale-110 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm14 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg>
              <span className="text-xs font-bold text-gray-700">Gate Scanner</span>
            </Link>

            <Link href="/admin/finance" className="group flex min-h-24 flex-col items-center justify-center rounded-xl border border-gray-100 bg-gray-50 p-3 text-center transition hover:bg-blue-50 sm:min-h-28">
              <svg className="w-6 h-6 text-green-600 mb-2 group-hover:scale-110 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <span className="text-xs font-bold text-gray-700">Record Payment</span>
            </Link>

            <Link href="/admin/messages" className="group flex min-h-24 flex-col items-center justify-center rounded-xl border border-gray-100 bg-gray-50 p-3 text-center transition hover:bg-blue-50 sm:min-h-28">
              <svg className="w-6 h-6 text-orange-500 mb-2 group-hover:scale-110 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              <span className="text-xs font-bold text-gray-700">Communication Centre</span>
            </Link>
          </div>
        </div>

        {/* RECENT GATE ACTIVITY */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <details className="min-w-0 flex-1">
              <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <span><span className="block text-base font-bold text-gray-800">Recent Gate Activity</span><span className="mt-0.5 block text-xs text-gray-500">{recentGateLogs.length} latest records</span></span>
                <span aria-hidden="true" className="shrink-0 text-slate-400">⌄</span>
              </summary>
              {recentGateLogs.length === 0 ? (
                <p className="pt-3 text-sm text-gray-500">No gate activity recorded yet today.</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {recentGateLogs.map((log) => (
                    <div key={log.id} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border border-gray-100">
                      <div>
                        <p className="font-semibold text-sm text-gray-800">{log.learner.firstName} {log.learner.lastName}</p>
                        <p className="text-xs text-gray-500">Adm: {log.learner.admissionNo}</p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-block px-2 py-1 rounded text-xs font-bold ${log.type === 'ARRIVAL' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {log.type}
                        </span>
                        <p className="text-xs text-gray-500 mt-1">{log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </details>
            <Link href="/admin/gate" className="shrink-0 pt-2 text-xs font-semibold text-primary hover:underline">View All</Link>
          </div>
        </div>

      </div>
    </div>
  );
}