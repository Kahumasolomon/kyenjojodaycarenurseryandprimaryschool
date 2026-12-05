import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ParentsListPage() {
  await requireAdmin();
  const parents = await prisma.user.findMany({
    where: { role: "PARENT" },
    include: { guardianProfile: true },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold text-primary">Parent Accounts</h1>
        <Link href="/admin/parents/new" className="rounded bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
          Add Parent
        </Link>
      </div>
      
      <div className="mt-4 overflow-hidden rounded border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-600">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {parents.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-medium text-primary">{p.name}</td>
                <td className="px-4 py-3">{p.email}</td>
                <td className="px-4 py-3">{p.guardianProfile?.phone || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}