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
    <div className="w-full min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-serif text-2xl font-bold text-primary">Teacher Accounts</h1>
        <Link href="/admin/teachers/new" className="inline-flex w-full items-center justify-center rounded bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-dark sm:w-auto">
          Add Teacher
        </Link>
      </div>

      <div className="mt-4 w-full min-w-0 rounded border border-gray-200 bg-white">
        <div className="w-full overflow-x-auto overscroll-x-contain">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-600">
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
                    <div className="inline-flex items-center justify-end gap-3 whitespace-nowrap">
                      <Link href={`/admin/teachers/${t.id}/edit`} className="text-xs text-primary underline">Edit</Link>
                      <form action={deleteTeacherAction}>
                        <input type="hidden" name="id" value={t.id} />
                        <button type="submit" className="text-xs text-red-600 underline">Delete</button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
              {teachers.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-gray-500">No teacher accounts found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-2 text-xs text-gray-500 sm:hidden">Swipe the table left or right to see all columns.</p>
    </div>
  );
}