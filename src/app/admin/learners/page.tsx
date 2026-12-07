import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { createLearnerLoginAction } from "./actions";
import FilterBar from "@/components/admin/FilterBar";
import DeleteButton from "@/components/admin/DeleteButton";
import PrintMenu from "@/components/admin/PrintMenu";
import PrintModal from "@/components/admin/PrintModal";
import Pagination from "@/components/admin/Pagination";

export const dynamic = "force-dynamic";

export default async function LearnersListPage({
  searchParams,
}: {
  searchParams: { q?: string; class?: string; sex?: string; fees?: string; att?: string; date?: string; page?: string };
}) {
  await requireAdmin();

  const query = searchParams.q || "";
  const cls = searchParams.class || "";
  const sex = searchParams.sex || "";
  const fees = searchParams.fees || "";
  const att = searchParams.att || "";
  const dateStr = searchParams.date || "";
  
  // Pagination Logic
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

  // 1. Fetch all matching database records (before in-memory filtering)
  let allLearners = await prisma.learnerProfile.findMany({
    where,
    include: {
      user: true,
      invoices: { include: { payments: true } },
      attendances: { where: { date: targetDate } },
      gateLogs: { where: { timestamp: { gte: targetDate, lt: nextDay } } },
    },
    orderBy: { firstName: "asc" },
  });

  // 2. Apply In-Memory Filters (Fees & Attendance)
  if (fees === "cleared") {
    allLearners = allLearners.filter((l) => {
      const billed = l.invoices.reduce((sum, inv) => sum + inv.amount, 0);
      const paid = l.invoices.reduce((sum, inv) => sum + inv.payments.reduce((s, p) => s + p.amount, 0), 0);
      return billed > 0 && billed <= paid;
    });
  } else if (fees === "owing") {
    allLearners = allLearners.filter((l) => {
      const billed = l.invoices.reduce((sum, inv) => sum + inv.amount, 0);
      const paid = l.invoices.reduce((sum, inv) => sum + inv.payments.reduce((s, p) => s + p.amount, 0), 0);
      return billed > paid;
    });
  }

  if (att === "present") allLearners = allLearners.filter((l) => l.attendances.some((a) => a.status === "PRESENT") || l.gateLogs.some((g) => g.type === "ARRIVAL"));
  if (att === "absent") allLearners = allLearners.filter((l) => l.attendances.some((a) => a.status === "ABSENT"));
  if (att === "left") allLearners = allLearners.filter((l) => l.gateLogs.some((g) => g.type === "DEPARTURE"));

  // 3. Calculate Pagination
  const totalFiltered = allLearners.length;
  const totalPages = Math.ceil(totalFiltered / ITEMS_PER_PAGE);
  
  // 4. Slice the learners for the current page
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
          <PrintMenu learners={allLearners} />
          <Link 
            href="/admin/learners/new" 
            className="flex-1 sm:flex-none text-center rounded-md bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black transition shadow-sm"
          >
            + Admit Learner
          </Link>
        </div>
      </div>

      <FilterBar />

      {/* MOBILE VIEW */}
      <div className="md:hidden space-y-3">
        {learners.map((l) => (
          <details key={l.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden group">
            <summary className="p-4 flex items-center gap-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              {l.photoUrl ? (
                <img src={l.photoUrl} alt="Photo" className="h-12 w-12 rounded-full object-cover border" />
              ) : (
                <div className="h-12 w-12 rounded-full bg-gray-100 border flex items-center justify-center text-xs text-gray-400">No Img</div>
              )}
              <div className="flex-1">
                <h3 className="font-bold text-gray-800 text-base leading-tight">{l.firstName} {l.lastName}</h3>
                <p className="text-xs text-primary font-semibold mt-0.5">{l.admissionNo} • {l.classLevel} {l.stream}</p>
              </div>
              <div className="text-gray-400 group-open:rotate-180 transition-transform">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
              </div>
            </summary>

            <div className="px-4 pb-4 border-t border-gray-100 pt-3">
              <div className="bg-gray-50 rounded-lg p-2 flex flex-col gap-1 text-xs mb-3">
                <span className="text-gray-500 font-medium">Login Status:</span>
                {l.user ? (
                  <span className="text-green-600 font-bold truncate">{l.user.email}</span>
                ) : (
                  <form action={createLearnerLoginAction} className="flex gap-1 mt-1">
                    <input type="hidden" name="id" value={l.id} />
                    <input name="email" type="email" placeholder="Email" required className="w-full rounded border px-2 py-1.5 text-[10px]" />
                    <input name="password" type="text" placeholder="Pass" required className="w-16 rounded border px-2 py-1.5 text-[10px]" />
                    <button type="submit" className="bg-gray-800 text-white text-[10px] px-2 rounded hover:bg-gray-700">Create</button>
                  </form>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Link href={`/admin/learners/${l.id}/edit`} className="flex-1 text-center rounded-md border border-gray-300 bg-white px-2 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">Edit</Link>
                <div className="flex-1 flex justify-center">
                  <PrintModal title="Learner Form" type="filled" learner={l} buttonStyle="icon" />
                </div>
                <Link href={`/admin/learners/${l.id}/id-card`} className="flex-1 text-center rounded-md border border-gray-300 bg-white px-2 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">ID Card</Link>
                <Link href={`/reports/${l.id}`} className="flex-1 text-center rounded-md border border-gray-300 bg-white px-2 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">Report</Link>
                <div className="flex-1 flex justify-center">
                  <DeleteButton id={l.id} />
                </div>
              </div>
            </div>
          </details>
        ))}
      </div>

      {/* DESKTOP VIEW */}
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
                <td className="px-4 py-3 text-right space-x-1.5 items-center">
                  <Link href={`/admin/learners/${l.id}/edit`} className="inline-block rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">Edit</Link>
                  <div className="inline-block"><PrintModal title="Learner Form" type="filled" learner={l} buttonStyle="icon" /></div>
                  <Link href={`/admin/learners/${l.id}/id-card`} className="inline-block rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">ID Card</Link>
                  <Link href={`/reports/${l.id}`} className="inline-block rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">Report</Link>
                  <div className="inline-block"><DeleteButton id={l.id} /></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* PAGINATION COMPONENT */}
      <Pagination currentPage={currentPage} totalPages={totalPages} searchParams={searchParams} />
      
    </div>
  );
}