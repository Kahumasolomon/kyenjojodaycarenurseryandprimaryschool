import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import CommunityForm from "@/components/admin/CommunityForm";
import { createProfileAction, deleteProfileAction } from "./actions";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminCommunityPage() {
  await requireAdmin();
  const profiles = await prisma.communityProfile.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="max-w-5xl mx-auto grid gap-6 md:grid-cols-3">
      <div className="md:col-span-1">
        <CommunityForm action={createProfileAction} />
      </div>
      
      <div className="md:col-span-2 space-y-4">
        <h1 className="font-serif text-2xl font-bold text-primary">PTA & Prefects</h1>
        <div className="grid gap-3 md:hidden">
          {profiles.map(p => (
            <article key={p.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className={`inline-flex rounded px-2 py-1 text-[10px] font-bold ${p.type === "PTA" ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-purple-800"}`}>{p.type}</span>
                  <p className="mt-2 break-words font-semibold text-primary">{p.name}</p>
                  <p className="text-xs text-gray-500">{p.title}</p>
                </div>
                <ConfirmSubmitButton action={deleteProfileAction} fields={{ id: p.id }} title={`Delete ${p.name}'s profile?`} message="This profile will be permanently removed from the PTA and prefects section." confirmLabel="Delete profile" />
              </div>
            </article>
          ))}
          {profiles.length === 0 && <div className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">No profiles added yet.</div>}
        </div>
        <div className="hidden overflow-hidden rounded border border-gray-200 bg-white md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Name / Title</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {profiles.map(p => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${p.type === 'PTA' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                      {p.type}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-primary">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.title}</p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ConfirmSubmitButton action={deleteProfileAction} fields={{ id: p.id }} title={`Delete ${p.name}'s profile?`} message="This profile will be permanently removed from the PTA and prefects section." confirmLabel="Delete profile" />
                  </td>
                </tr>
              ))}
              {profiles.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-500">No profiles added yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}