"use client";

import { useRef, useState } from "react";
import { addGroupMembersAction, cancelGroupPostingRestrictionAction, leaveGroupConversationAction, removeGroupMemberAction, restrictGroupPostingAction } from "../actions";
import ConfirmationModal from "@/components/admin/ConfirmationModal";

type Member = { id: string; name: string; role: string; isCreator: boolean; postingRestrictedUntil: string | null; postingRestrictedById: string | null };
type Contact = { id: string; name: string; role: string };

export default function ConversationInfoPanel({
  conversationId, title, isGroup, members, availableUsers, canManage, canModerate, isAdmin, canLeaveGroup, currentUserId,
}: {
  conversationId: string; title: string; isGroup: boolean; members: Member[]; availableUsers: Contact[]; canManage: boolean; canModerate: boolean; isAdmin: boolean; canLeaveGroup: boolean; currentUserId: string;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [restrictTarget, setRestrictTarget] = useState<Member | null>(null);
  const removeForm = useRef<HTMLFormElement>(null);
  const leaveForm = useRef<HTMLFormElement>(null);
  const toggle = (id: string, checked: boolean) => setSelected((items) => checked ? [...items, id] : items.filter((item) => item !== id));
  const isRestricted = (member: Member) => Boolean(member.postingRestrictedUntil && new Date(member.postingRestrictedUntil).getTime() > Date.now());
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex min-h-10 shrink-0 items-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">{isGroup ? "Group info" : "Contact info"}</button>
      {open && <div className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/55 p-3" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="conversation-info-title" className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div><h2 id="conversation-info-title" className="text-lg font-bold text-slate-900">{isGroup ? "Group info" : "Contact info"}</h2><p className="mt-1 break-words text-sm text-slate-500">{title}</p></div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close information panel" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-lg text-slate-600">×</button>
          </div>
          <div className="mt-4 rounded-xl bg-slate-50 px-3 py-3"><p className="text-xs font-semibold text-slate-800">{members.length} member{members.length === 1 ? "" : "s"}</p><p className="mt-1 text-[11px] text-slate-500">Conversation history remains with the group when membership changes.</p></div>
          <div className="mt-3 space-y-1">
            {members.map((member) => {
              const restricted = isRestricted(member);
              const canLift = isAdmin || member.postingRestrictedById === currentUserId;
              return <div key={member.id} className="flex min-h-12 items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-50">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">{member.name.split(/\s+/).map((part) => part[0]).slice(0,2).join("").toUpperCase()}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800">{member.name}{member.id === currentUserId ? " · You" : ""}</span><span className="block text-[10px] text-slate-500">{member.role.replaceAll("_", " ")}{member.isCreator ? " · Group creator" : ""}</span>
                  {restricted && <span className="mt-1 block text-[10px] font-semibold text-amber-700">Posting restricted until {new Date(member.postingRestrictedUntil!).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}
                </span>
                {isGroup && canModerate && member.id !== currentUserId && ["PARENT","TEACHER"].includes(member.role) && !restricted && <button type="button" onClick={() => setRestrictTarget(member)} className="min-h-8 rounded-lg border border-amber-200 px-2.5 text-[10px] font-semibold text-amber-800 hover:bg-amber-50">Restrict</button>}
                {isGroup && restricted && canLift && <form action={cancelGroupPostingRestrictionAction}><input type="hidden" name="conversationId" value={conversationId} /><input type="hidden" name="targetId" value={member.id} /><button type="submit" className="min-h-8 rounded-lg border border-emerald-200 px-2.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-50">Lift</button></form>}
                {isGroup && canManage && member.id !== currentUserId && !member.isCreator && <button type="button" onClick={() => setRemoveTarget(member)} className="min-h-8 rounded-lg border border-rose-200 px-2.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-50">Remove</button>}
              </div>;
            })}
          </div>
          {isGroup && canManage && availableUsers.length > 0 && <details className="mt-4 rounded-xl border border-slate-200 p-3">
            <summary className="cursor-pointer text-xs font-semibold text-indigo-700">Add members</summary>
            <form action={addGroupMembersAction} className="mt-3 space-y-3">
              <input type="hidden" name="conversationId" value={conversationId} /><input type="hidden" name="returnTo" value="conversation" />
              <div className="max-h-48 space-y-1 overflow-y-auto">
                {availableUsers.map((contact) => <label key={contact.id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 hover:bg-slate-50"><input type="checkbox" checked={selected.includes(contact.id)} onChange={(event) => toggle(contact.id, event.target.checked)} className="h-4 w-4" /><span className="min-w-0"><span className="block truncate text-xs font-semibold">{contact.name}</span><span className="text-[10px] text-slate-500">{contact.role.replaceAll("_", " ")}</span></span></label>)}
              </div>
              {selected.map((id) => <input key={id} type="hidden" name="memberIds" value={id} />)}
              <button type="submit" disabled={!selected.length} className="min-h-10 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white disabled:opacity-40">Add selected members</button>
            </form>
          </details>}
          {isGroup && <div className="mt-4 flex flex-wrap justify-end gap-2"><a href={"/messages?view=media&conversationId=" + conversationId} className="min-h-10 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Shared media</a>{canLeaveGroup && <button type="button" onClick={() => setLeaveOpen(true)} className="min-h-10 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Leave group</button>}</div>}
        </section>
      </div>}
      {restrictTarget && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 p-4"><section role="dialog" aria-modal="true" aria-labelledby="restrict-group-posting" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <h2 id="restrict-group-posting" className="text-lg font-bold text-slate-900">Temporarily restrict group posting</h2>
        <p className="mt-1 text-xs text-slate-500">This affects posting only in this group. Private messaging remains available.</p>
        <form action={restrictGroupPostingAction} onSubmit={() => setRestrictTarget(null)} className="mt-4 space-y-3">
          <input type="hidden" name="conversationId" value={conversationId} /><input type="hidden" name="targetId" value={restrictTarget.id} />
          <label className="block text-xs font-semibold text-slate-700">Duration
            <select name="durationMinutes" defaultValue="5" className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-3 text-sm">{[1,5,10,15,30,60].map((minutes) => <option key={minutes} value={minutes}>{minutes} minute{minutes === 1 ? "" : "s"}</option>)}</select>
          </label>
          <label className="block text-xs font-semibold text-slate-700">Reason
            <textarea name="reason" required maxLength={300} rows={3} placeholder="Briefly record the reason for moderation." className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setRestrictTarget(null)} className="min-h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold">Cancel</button><button type="submit" className="min-h-10 rounded-lg bg-amber-700 px-4 text-xs font-semibold text-white">Apply restriction</button></div>
        </form>
      </section></div>}
      <form ref={removeForm} action={removeGroupMemberAction} className="hidden"><input type="hidden" name="conversationId" value={conversationId} /><input type="hidden" name="memberId" value={removeTarget?.id ?? ""} /></form>
      <ConfirmationModal isOpen={Boolean(removeTarget) && !restrictTarget} title={"Remove " + (removeTarget?.name ?? "this member") + "?"} message="They will no longer see new group messages. Existing group history remains available to the remaining members." confirmLabel="Remove member" onCancel={() => setRemoveTarget(null)} onConfirm={() => removeForm.current?.requestSubmit()} />
      <form ref={leaveForm} action={leaveGroupConversationAction} className="hidden"><input type="hidden" name="conversationId" value={conversationId} /></form>
      <ConfirmationModal isOpen={leaveOpen} title="Leave this group?" message="You will stop receiving new group messages. The conversation and its history will remain for the other members." confirmLabel="Leave group" onCancel={() => setLeaveOpen(false)} onConfirm={() => leaveForm.current?.requestSubmit()} />
    </>
  );
}
