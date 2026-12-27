"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { addGroupMembersAction, deleteConversationForEveryoneAction, renameGroupConversationAction } from "./actions";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

type GroupContact = { id: string; name: string; role: string };

export default function AdminGroupActions({
  conversationId,
  title,
  availableUsers,
}: {
  conversationId: string;
  title: string;
  availableUsers: GroupContact[];
}) {
  const [renaming, setRenaming] = useState(false);
  const [adding, setAdding] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [memberQuery, setMemberQuery] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const filteredUsers = availableUsers.filter((member) =>
    (member.name + " " + member.role.replaceAll("_", " ")).toLocaleLowerCase().includes(memberQuery.trim().toLocaleLowerCase())
  );
  const deleteFormRef = useRef<HTMLFormElement>(null);

  function toggleMember(id: string, checked: boolean) {
    setSelectedIds((current) => checked ? [...current, id] : current.filter((value) => value !== id));
  }

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      <Link href={`/messages/${conversationId}`} className="inline-flex min-h-9 items-center rounded-lg bg-emerald-50 px-3 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100">Open chat</Link>
      {availableUsers.length > 0 && (
        <button type="button" onClick={() => { setSelectedIds([]); setMemberQuery(""); setAdding(true); }} className="min-h-9 rounded-lg border border-emerald-200 px-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50">Add members</button>
      )}
      <button type="button" onClick={() => setRenaming(true)} className="min-h-9 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50">Rename</button>
      <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-9 rounded-lg border border-rose-200 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50">Delete</button>

      {adding && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="admin-add-group-members" className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
            <h2 id="admin-add-group-members" className="text-lg font-bold text-slate-900">Add members</h2>
            <p className="mt-1 text-sm text-slate-500">Choose active school accounts to join “{title}”. Other Staff can participate in groups, including groups with Teachers.</p>
            <form action={addGroupMembersAction} className="mt-4 space-y-4">
              <input type="hidden" name="conversationId" value={conversationId} />
              <div className="space-y-2">
                <input type="search" value={memberQuery} onChange={(event) => setMemberQuery(event.target.value)} placeholder="Search by name or role…" aria-label="Search group members" className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-500">{selectedIds.length} selected · {filteredUsers.length} shown</span>
                  <span className="flex gap-3">
                    <button type="button" onClick={() => setSelectedIds((current) => [...new Set([...current, ...filteredUsers.map((member) => member.id)])])} className="font-semibold text-emerald-700 hover:underline" disabled={!filteredUsers.length}>Select shown</button>
                    <button type="button" onClick={() => setSelectedIds([])} className="font-semibold text-slate-500 hover:underline" disabled={!selectedIds.length}>Clear</button>
                  </span>
                </div>
              </div>
              <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
                {filteredUsers.map((member) => (
                  <label key={member.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-slate-50">
                    <input type="checkbox" checked={selectedIds.includes(member.id)} onChange={(event) => toggleMember(member.id, event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-800">{member.name}</span>
                      <span className="block text-[11px] text-slate-500">{member.role === "OTHER_STAFF" ? "Other Staff" : member.role.replaceAll("_", " ")}</span>
                    </span>
                  </label>
                ))}
                {!filteredUsers.length && <p className="px-3 py-8 text-center text-sm text-slate-500">No matching active accounts.</p>}
              </div>
              {selectedIds.map((id) => <input key={id} type="hidden" name="memberIds" value={id} />)}
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => setAdding(false)} className="min-h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold">Cancel</button>
                <button type="submit" disabled={!selectedIds.length} className="min-h-10 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">Add {selectedIds.length || ""} member{selectedIds.length === 1 ? "" : "s"}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {renaming && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="admin-rename-group" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <h2 id="admin-rename-group" className="text-lg font-bold text-slate-900">Rename group</h2>
            <p className="mt-1 text-sm text-slate-500">All members will see the updated group name.</p>
            <form action={renameGroupConversationAction} className="mt-4 space-y-3">
              <input type="hidden" name="conversationId" value={conversationId} />
              <input name="title" required maxLength={100} defaultValue={title} aria-label="New group name" className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRenaming(false)} className="min-h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold">Cancel</button>
                <button type="submit" className="min-h-10 rounded-lg bg-indigo-700 px-4 text-xs font-semibold text-white">Save name</button>
              </div>
            </form>
          </section>
        </div>
      )}

      <form ref={deleteFormRef} action={deleteConversationForEveryoneAction} className="hidden">
        <input type="hidden" name="conversationId" value={conversationId} />
      </form>
      <ConfirmationModal
        isOpen={confirmDelete}
        title={`Delete “${title}” for everyone?`}
        message="This permanently removes the group and its messages for all members. This cannot be undone."
        confirmLabel="Delete group"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => deleteFormRef.current?.requestSubmit()}
      />
    </div>
  );
}
