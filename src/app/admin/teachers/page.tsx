import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import DeleteTeacherButton from "@/components/admin/DeleteTeacherButton";
import LiveSearchInput from "@/components/shared/LiveSearchInput";

export const dynamic = "force-dynamic";

export default async function TeachersListPage({ searchParams }: { searchParams: { q?: string } }) {
  await requireAdmin();
  const query = (searchParams.q || "").trim();
  const teachers = await prisma.user.findMany({
    where: {
      role: "TEACHER",
      ...(query ? { OR: [
        { name: { contains: query, mode: "insensitive" } },
        { email: { contains: query, mode: "insensitive" } },
      ] } : {}),
    },
    include: { teacherProfile: { include: { classTeacherAssignment: true } } },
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

      <div className="mt-4 rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
        <LiveSearchInput placeholder="Search teacher name or email" ariaLabel="Search teacher accounts" className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm" />
        <p className="mt-1 text-xs text-gray-500">{teachers.length} teacher account(s) {query ? "matching your search" : "found"}</p>
      </div>

      <div className="mt-4 grid gap-3 md:hidden">
        {teachers.map((t) => (
          <article key={t.id} className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <Link href={`/admin/teachers/${t.id}`} className="break-words text-sm font-semibold text-primary underline">{t.name}</Link>
                <p className="break-all text-xs text-gray-600">{t.email}</p>
              </div>
              {t.teacherProfile?.isHeadTeacher && <span className="rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700">Head Teacher</span>}
            </div>
            <p className="mt-3 text-xs leading-5 text-gray-600">
              {t.teacherProfile?.classTeacherAssignment
                ? `Class teacher · ${t.teacherProfile.classTeacherAssignment.classLevel}${t.teacherProfile.classTeacherAssignment.stream ? " · " + t.teacherProfile.classTeacherAssignment.stream : " · All streams"}`
                : "No class-teacher stream assigned"}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-gray-100 pt-3 text-xs font-semibold">
              <Link href={`/admin/teachers/${t.id}/assignments`} className="text-primary underline">Manage assignments</Link>
              <Link href={`/admin/teachers/${t.id}/edit`} className="text-primary underline">Edit</Link>
              <DeleteTeacherButton teacherId={t.id} teacherName={t.name} />
            </div>
          </article>
        ))}
        {teachers.length === 0 && <div className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">No teacher accounts match this search.</div>}
      </div>

      <div className="mt-4 hidden w-full min-w-0 rounded border border-gray-200 bg-white md:block">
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
                  <td className="px-4 py-3 font-medium text-primary"><Link href={`/admin/teachers/${t.id}`} className="underline">{t.name}</Link><p className="text-xs font-normal text-gray-500">View profile & activity</p></td>
                  <td className="px-4 py-3">{t.email}</td>
                  <td className="px-4 py-3">
                    <div>{t.teacherProfile?.classTeacherAssignment ? t.teacherProfile.classTeacherAssignment.classLevel + (t.teacherProfile.classTeacherAssignment.stream ? " · " + t.teacherProfile.classTeacherAssignment.stream : " · All streams") : "No class-teacher stream assigned"}</div>
                    {t.teacherProfile?.isHeadTeacher && <div className="text-xs font-semibold text-indigo-700">Head Teacher</div>}
                    <Link href={`/admin/teachers/${t.id}/assignments`} className="text-xs text-primary underline">Manage assignments</Link>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-3 whitespace-nowrap">
                      <Link href={`/admin/teachers/${t.id}/edit`} className="text-xs text-primary underline">Edit</Link>
                      <DeleteTeacherButton teacherId={t.id} teacherName={t.name} />
                    </div>
                  </td>
                </tr>
              ))}
              {teachers.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No teacher accounts match this search.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
