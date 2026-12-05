import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export default async function TeachersListPage() {
  await requireAdmin();
  const teachers = await prisma.user.findMany({
    where: { role: "TEACHER" },
    include: { teacherProfile: true },
    orderBy: { name: "asc" }
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold text-primary">Teacher Accounts</h1>
        <Link href="/admin/teachers/new" className="rounded bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
          Add Teacher
        </Link>
      </div>
      
      <div className="mt-4 overflow-hidden rounded border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-600">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Assigned Class</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {teachers.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 font-medium text-primary">{t.name}</td>
                <td className="px-4 py-3">{t.email}</td>
                <td className="px-4 py-3">{t.teacherProfile?.assignedClass || "-"} {t.teacherProfile?.assignedStream}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}