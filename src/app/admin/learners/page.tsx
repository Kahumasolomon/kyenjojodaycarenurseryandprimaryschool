import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { createLearnerLoginAction } from "./actions";
import FilterBar from "@/components/admin/FilterBar";
import DeleteButton from "@/components/admin/DeleteButton";

export const dynamic = "force-dynamic";

export default async function LearnersListPage({
  searchParams,
}: {
  searchParams: { q?: string; class?: string; sex?: string; fees?: string; att?: string; date?: string };
}) {
  await requireAdmin();

  const query = searchParams.q || "";
  const cls = searchParams.class || "";
  const sex = searchParams.sex || "";
  const fees = searchParams.fees || "";
  const att = searchParams.att || "";
  const dateStr = searchParams.date || "";

  // Target date for attendance filtering (default to today)
  const targetDate = dateStr ? new Date(dateStr) : new Date();
  targetDate.setHours(0, 0, 0, 0);
  const nextDay = new Date(targetDate);
  nextDay.setDate(nextDay.getDate() + 1);

  // Build the Prisma query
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

  // Fetch learners with relations needed for filtering
  let learners = await prisma.learnerProfile.findMany({
    where,
    include: {
      user: true,
      invoices: { include: { payments: true } },
      attendances: { where: { date: targetDate } },
      gateLogs: { where: { timestamp: { gte: targetDate, lt: nextDay } } },
    },
    orderBy: { firstName: "asc" },
  });

  // In-memory filtering for Fees
  if (fees === "cleared") {
    learners = learners.filter((l) => {
      const billed = l.invoices.reduce((sum, inv) => sum + inv.amount, 0);
      const paid = l.invoices.reduce((sum, inv) => sum + inv.payments.reduce((s, p) => s + p.amount, 0), 0);
      return billed > 0 && billed <= paid;
    });
  } else if (fees === "owing") {
    learners = learners.filter((l) => {
      const billed = l.invoices.reduce((sum, inv) => sum + inv.amount, 0);
      const paid = l.invoices.reduce((sum, inv) => sum + inv.payments.reduce((s, p) => s + p.amount, 0), 0);
      return billed > paid;
    });
  }

  // In-memory filtering for Attendance / Gate status
  if (att === "present") {
    learners = learners.filter((l) => l.attendances.some((a) => a.status === "PRESENT") || l.gateLogs.some((g) => g.type === "ARRIVAL"));
  } else if (att === "absent") {
    learners = learners.filter((l) => l.attendances.some((a) => a.status === "ABSENT"));
  } else if (att === "left") {
    learners = learners.filter((l) => l.gateLogs.some((g) => g.type === "DEPARTURE"));
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary">Learner Records</h1>
          <p className="text-sm text-gray-500 mt-1">{learners.length} learner(s) found</p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <Link 
            href="/admin/learners/print" 
            target="_blank" 
            className="flex-1 sm:flex-none text-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition"
          >
            Print Form
          </Link>
          <Link 
            href="/admin/learners/new" 
            className="flex-1 sm:flex-none text-center rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark transition shadow-sm"
          >
            + Admit Learner
          </Link>
        </div>
      </div>

      <FilterBar />

      {/* MOBILE VIEW (CARDS) */}
      <div className="md:hidden space-y-4">
        {learners.map((l) => (
          <div key={l.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              {l.photoUrl ? (
                <img src={l.photoUrl} alt="Photo" className="h-12 w-12 rounded-full object-cover border" />
              ) : (
                <div className="h-12 w-12 rounded-full bg-gray-100 border flex items-center justify-center text-xs text-gray-400">No Img</div>
              )}
              <div className="flex-1">
                <h3 className="font-bold text-gray-800 text-lg">{l.firstName} {l.lastName}</h3>
                <p className="text-xs text-primary font-semibold">{l.admissionNo} • {l.classLevel} {l.stream}</p>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-2 flex items-center justify-between text-xs">
              <span className="text-gray-500 font-medium">Login Status:</span>
              {l.user ? (
                <span className="text-green-600 font-bold truncate max-w-[150px]">{l.user.email}</span>
              ) : (
                <form action={createLearnerLoginAction} className="flex gap-1">
                  <input type="hidden" name="id" value={l.id} />
                  <input name="email" type="email" placeholder="Email" required className="w-24 rounded border px-1.5 py-1 text-[10px]" />
                  <input name="password" type="text" placeholder="Pass" required className="w-16 rounded border px-1.5 py-1 text-[10px]" />
                  <button type="submit" className="bg-gray-800 text-white text-[10px] px-2 py-1 rounded hover:bg-gray-700">Create</button>
                </form>
              )}
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex flex-wrap gap-2 pt-1 border-t">
              <Link href={`/admin/learners/${l.id}/edit`} className="flex-1 text-center rounded-md bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-100 transition">Edit</Link>
              <Link href={`/admin/learners/${l.id}/id-card`} className="flex-1 text-center rounded-md bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-600 hover:bg-indigo-100 transition">ID Card</Link>
              <Link href={`/reports/${l.id}`} className="flex-1 text-center rounded-md bg-green-50 px-3 py-1.5 text-xs font-bold text-green-600 hover:bg-green-100 transition">Report</Link>
              <DeleteButton id={l.id} />
            </div>
          </div>
        ))}
        {learners.length === 0 && (
          <div className="text-center py-10 bg-white rounded-xl border border-gray-200">
            <p className="text-gray-500">No learners found matching your filters.</p>
          </div>
        )}
      </div>

      {/* DESKTOP VIEW (TABLE) */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-600">
            <tr>
              <th className="px-4 py-3">Photo</th>
              <th className="px-4 py-3">Adm No</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Login Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {learners.map((l) => (
              <tr key={l.id} className="hover:bg-gray-50 transition">
                <td className="px-4 py-2">
                  {l.photoUrl ? (
                    <img src={l.photoUrl} alt="Photo" className="h-9 w-9 rounded-full object-cover border" />
                  ) : (
                    <div className="h-9 w-9 rounded-full bg-gray-100 border flex items-center justify-center text-[10px] text-gray-400">No Img</div>
                  )}
                </td>
                <td className="px-4 py-3 font-bold text-primary">{l.admissionNo}</td>
                <td className="px-4 py-3 font-medium text-gray-800">{l.firstName} {l.lastName}</td>
                <td className="px-4 py-3 text-gray-600">{l.classLevel} {l.stream}</td>
                <td className="px-4 py-3">
                  {l.user ? (
                    <span className="text-xs text-green-700 font-semibold bg-green-50 px-2 py-1 rounded-md border border-green-200">{l.user.email}</span>
                  ) : (
                    <form action={createLearnerLoginAction} className="flex gap-1">
                      <input type="hidden" name="id" value={l.id} />
                      <input name="email" type="email" placeholder="Email" required className="w-32 rounded border px-2 py-1 text-xs" />
                      <input name="password" type="text" placeholder="Pass" required className="w-20 rounded border px-2 py-1 text-xs" />
                      <button type="submit" className="bg-gray-800 text-white text-xs px-2 py-1 rounded hover:bg-gray-700">Create</button>
                    </form>
                  )}
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <Link href={`/admin/learners/${l.id}/edit`} className="inline-block rounded-md bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-100 transition">Edit</Link>
                  <Link href={`/admin/learners/${l.id}/id-card`} className="inline-block rounded-md bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-600 hover:bg-indigo-100 transition">ID Card</Link>
                  <Link href={`/reports/${l.id}`} className="inline-block rounded-md bg-green-50 px-3 py-1.5 text-xs font-bold text-green-600 hover:bg-green-100 transition">Report</Link>
                  <DeleteButton id={l.id} />
                </td>
              </tr>
            ))}
            {learners.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">No learners found matching your filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}