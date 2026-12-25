import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import DeleteStaffButton from "@/components/admin/DeleteStaffButton";

export default async function StaffListPage() {
  await requireAdmin();
  const staff = await prisma.staffMember.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-3 py-4 sm:px-5 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="break-words font-serif text-2xl font-bold text-primary">Staff & Prefects</h1><p className="mt-1 text-sm text-gray-500">Manage the people and profiles displayed on the school website.</p></div>
        <Link href="/admin/staff/new" className="inline-flex min-h-10 items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">Add Profile</Link>
      </div>
      <ul className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {staff.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
            {s.photoPath ? <img src={s.photoPath} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" /> : <div className="h-11 w-11 shrink-0 rounded-full bg-gray-100" />}
            <div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold text-primary">{s.name} <span className="text-xs font-normal text-gray-500">({s.category})</span></p><p className="text-xs text-gray-600">{s.title}</p></div>
            <div className="flex w-full shrink-0 items-center justify-end gap-4 sm:w-auto"><Link href={`/admin/staff/${s.id}/edit`} className="inline-flex min-h-10 items-center text-xs font-semibold text-primary underline underline-offset-2">Edit</Link><DeleteStaffButton id={s.id} name={s.name} /></div>
          </li>
        ))}
        {staff.length === 0 && <li className="p-5 text-sm text-gray-500">No staff profiles yet.</li>}
      </ul>
    </div>
  );
}
