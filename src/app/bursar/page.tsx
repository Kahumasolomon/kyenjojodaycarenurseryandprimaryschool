import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function BursarDashboard({
  searchParams,
}: {
  searchParams: { tab?: string; q?: string; class?: string };
}) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "BURSAR" && user.role !== "ADMIN")) {
    redirect("/login");
  }

  const tab = searchParams.tab || "overview";
  const query = searchParams.q || "";
  const classFilter = searchParams.class || "";

  const where: any = {};
  if (query) {
    where.OR = [
      { firstName: { contains: query, mode: "insensitive" } },
      { lastName: { contains: query, mode: "insensitive" } },
      { admissionNo: { contains: query, mode: "insensitive" } },
    ];
  }
  if (classFilter) where.classLevel = classFilter;

  const learners = await prisma.learnerProfile.findMany({
    where,
    include: {
      invoices: { include: { payments: true } },
      guardians: { include: { guardian: true } },
    },
    orderBy: { firstName: "asc" },
  });

  let totalBilled = 0;
  let totalPaid = 0;
  let defaultersCount = 0;

  learners.forEach(l => {
    const billed = l.invoices.reduce((s, i) => s + i.amount, 0);
    const paid = l.invoices.reduce((s, i) => s + i.payments.reduce((ps, p) => ps + p.amount, 0), 0);
    totalBilled += billed;
    totalPaid += paid;
    if (billed > paid) defaultersCount++;
  });

  const balance = totalBilled - totalPaid;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="Logo" className="h-10 w-auto" />
          <div>
            <h1 className="font-bold text-primary">Bursar Portal</h1>
            <p className="text-xs text-gray-500">{user.name}</p>
          </div>
        </div>
        <form action="/api/logout" method="post">
           <button type="submit" className="text-sm font-bold text-red-600 hover:bg-red-50 px-3 py-1 rounded">Sign Out</button>
        </form>
      </header>

      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl shadow-sm border border-gray-200">
          <Link href="/bursar?tab=overview" className={`px-4 py-2 rounded-lg text-sm font-bold transition ${tab === 'overview' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-100'}`}>Overview</Link>
          <Link href="/bursar?tab=invoices" className={`px-4 py-2 rounded-lg text-sm font-bold transition ${tab === 'invoices' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-100'}`}>Invoices</Link>
          <Link href="/bursar?tab=payments" className={`px-4 py-2 rounded-lg text-sm font-bold transition ${tab === 'payments' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-100'}`}>Payments</Link>
          <Link href="/bursar?tab=defaulters" className={`px-4 py-2 rounded-lg text-sm font-bold transition ${tab === 'defaulters' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-100'}`}>Defaulters</Link>
        </div>

        <form className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Search Learner</label>
            <input name="q" defaultValue={query} placeholder="Name or Adm No" className="w-full rounded border p-2 text-sm" />
          </div>
          <div className="w-48">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Class</label>
            <select name="class" defaultValue={classFilter} className="w-full rounded border p-2 text-sm">
              <option value="">All Classes</option>
              <option value="P1">P1</option>
              <option value="P2">P2</option>
              <option value="P3">P3</option>
              <option value="P4">P4</option>
              <option value="P5">P5</option>
              <option value="P6">P6</option>
              <option value="P7">P7</option>
            </select>
          </div>
          <input type="hidden" name="tab" value={tab} />
          <button type="submit" className="bg-gray-900 text-white px-6 py-2 rounded text-sm font-bold hover:bg-black">Apply Filters</button>
        </form>

        {tab === "overview" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <p className="text-xs font-bold text-gray-500 uppercase">Total Billed</p>
              <p className="text-2xl font-bold text-gray-800 mt-2">{totalBilled.toLocaleString()} UGX</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <p className="text-xs font-bold text-gray-500 uppercase">Total Collected</p>
              <p className="text-2xl font-bold text-green-600 mt-2">{totalPaid.toLocaleString()} UGX</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <p className="text-xs font-bold text-gray-500 uppercase">Outstanding Balance</p>
              <p className="text-2xl font-bold text-red-600 mt-2">{balance.toLocaleString()} UGX</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <p className="text-xs font-bold text-gray-500 uppercase">Defaulters</p>
              <p className="text-2xl font-bold text-orange-500 mt-2">{defaultersCount}</p>
            </div>
          </div>
        )}

        {tab === "defaulters" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3">Learner</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Parent Contact</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {learners.map(l => {
                  const billed = l.invoices.reduce((s, i) => s + i.amount, 0);
                  const paid = l.invoices.reduce((s, i) => s + i.payments.reduce((ps, p) => ps + p.amount, 0), 0);
                  const bal = billed - paid;
                  if (bal <= 0) return null;
                  
                  const parentPhone = l.guardians[0]?.guardian.phone || "No Phone";

                  return (
                    <tr key={l.id}>
                      <td className="px-4 py-3 font-semibold">{l.firstName} {l.lastName}</td>
                      <td className="px-4 py-3">{l.classLevel}</td>
                      <td className="px-4 py-3 text-red-600 font-bold">{bal.toLocaleString()} UGX</td>
                      <td className="px-4 py-3 text-gray-600">{parentPhone}</td>
                      <td className="px-4 py-3 text-right">
                        <a href={`tel:${parentPhone}`} className="bg-blue-50 text-blue-600 px-3 py-1 rounded font-bold hover:bg-blue-100">Call</a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}