import { updateSubAdminPermissionsAction } from "./actions";

const permissions = [
  { key: "moderate_messages", label: "Moderate messages", description: "Temporarily restrict posting in a group." },
  { key: "moderate_attachments", label: "Moderate attachments", description: "Hide an inappropriate shared attachment for all participants; keep the file record and audit entry." },
  { key: "manage_groups", label: "Manage groups", description: "Create groups and manage members of groups they are allowed to manage." },
  { key: "publish_announcements", label: "Publish official announcements", description: "Publish and edit official school announcements." },
  { key: "communicate_teachers", label: "Communicate with Teachers", description: "Private messages with Teachers, including replies." },
  { key: "communicate_parents", label: "Communicate with Parents", description: "Private messages with Parents, including replies." },
  { key: "communicate_bursar", label: "Communicate with Bursar", description: "Private messages with the Bursar, including replies." },
  { key: "communicate_other_staff", label: "Communicate with Other Staff", description: "Private messages with Other Staff, including replies." },
] as const;

export default function SubAdminPermissionsEditor({ userId, granted }: { userId: string; granted: string[] }) {
  return (
    <details className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
      <summary className="cursor-pointer text-xs font-bold text-indigo-800">Set communication permissions</summary>
      <form action={updateSubAdminPermissionsAction} className="mt-3 space-y-3">
        <input type="hidden" name="userId" value={userId} />
        <div className="grid gap-2 sm:grid-cols-2">
          {permissions.map((permission) => (
            <label key={permission.key} className="flex min-w-0 items-start gap-2 rounded-lg bg-white p-2.5">
              <input type="checkbox" name="permissions" value={permission.key} defaultChecked={granted.includes(permission.key)} className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-700" />
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-slate-800">{permission.label}</span>
                <span className="mt-0.5 block text-[10px] leading-4 text-slate-500">{permission.description}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="text-[11px] leading-5 text-slate-600">Sub-Admins can use Messages only. These permissions do not grant access to learner records, marks, attendance, fees, payments, user administration, database controls or school settings. Admin and Head Teacher communication is available by default.</p>
        <button type="submit" className="min-h-10 rounded-lg bg-indigo-700 px-4 text-xs font-bold text-white hover:bg-indigo-800">Save permissions</button>
      </form>
    </details>
  );
}
