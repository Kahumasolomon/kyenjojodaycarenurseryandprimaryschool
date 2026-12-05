import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { deleteLearnerAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function LearnersListPage() {
  await requireAdmin();
  const learners = await prisma.learnerProfile.findMany({ orderBy: { firstName: "asc" } });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold text-primary">Learner Records</h1>
        <Link href="/admin/learners/new" className="rounded bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
          Admit Learner
        </Link>
      </div>
      
      <div className="mt-4 overflow-hidden rounded border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-600">
            <tr>
              <th className="px-4 py-3">Adm No</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Stream</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {learners.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 font-medium text-primary">{l.admissionNo}</td>
                <td className="px-4 py-3">{l.firstName} {l.lastName}</td>
                <td className="px-4 py-3">{l.classLevel}</td>
                <td className="px-4 py-3">{l.stream || "-"}</td>
                <td className="px-4 py-3 text-right space-x-3">
                  <Link href={`/admin/learners/${l.id}/id-card`} className="text-xs text-indigo-600 underline font-semibold">
                    ID Card
                  </Link>
                  <Link href={`/reports/${l.id}`} className="text-xs text-blue-600 underline font-semibold">
                    Report Card
                  </Link>
                  <form action={deleteLearnerAction} className="inline">
                    <input type="hidden" name="id" value={l.id} />
                    <button type="submit" className="text-xs text-red-600 underline">Delete</button>
                  </form>
                </td>
              </tr>
            ))}
            {learners.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">No learners admitted yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}