import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deleteTeacherAction } from "./actions";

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
              <th className="px-4 py-3">Responsibilities</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {teachers.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 font-medium text-primary">{t.name}</td>
                <td className="px-4 py-3">{t.email}</td>
                <td className="px-4 py-3">
                  <div>{t.teacherProfile?.assignedClass || "No default class"} {t.teacherProfile?.assignedStream}</div>
                  {t.teacherProfile?.isHeadTeacher && <div className="text-xs font-semibold text-indigo-700">Head Teacher</div>}
                  <Link href={`/admin/teachers/${t.id}/assignments`} className="text-xs text-primary underline">Manage assignments</Link>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/teachers/${t.id}/edit`} className="text-xs text-primary underline mr-3">Edit</Link>
                  <form action={deleteTeacherAction} className="inline">
                    <input type="hidden" name="id" value={t.id} />
                    <button type="submit" className="text-xs text-red-600 underline">Delete</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}