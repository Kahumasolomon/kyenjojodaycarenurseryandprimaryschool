import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deleteStaffAction } from "./actions";

export default async function StaffListPage() {
  await requireAdmin();
  const staff = await prisma.staffMember.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold text-primary">Staff & Prefects</h1>
        <Link href="/admin/staff/new" className="rounded bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-dark">Add Profile</Link>
      </div>
      <ul className="mt-4 divide-y divide-gray-200 rounded border border-gray-200 bg-white">
        {staff.map((s) => (
          <li key={s.id} className="flex items-center gap-3 p-3">
            {s.photoPath ? (
              <img src={s.photoPath} alt="" className="h-10 w-10 rounded-full object-cover" />
            ) : (
              <div className="h-10 w-10 rounded-full bg-gray-200" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-primary">{s.name} <span className="text-xs font-normal text-gray-500">({s.category})</span></p>
              <p className="text-xs text-gray-600">{s.title}</p>
            </div>
            <Link href={`/admin/staff/${s.id}/edit`} className="text-xs text-primary underline">Edit</Link>
            <form action={deleteStaffAction}>
              <input type="hidden" name="id" value={s.id} />
              <button type="submit" className="text-xs text-red-600 underline">Delete</button>
            </form>
          </li>
        ))}
        {staff.length === 0 && <li className="p-4 text-sm text-gray-500">No staff profiles yet.</li>}
      </ul>
    </div>
  );
}