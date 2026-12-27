import { moderateConversationAttachmentAction } from "../actions";

export default function ModerateAttachmentAction({ attachmentId }: { attachmentId: string }) {
  return (
    <details className="mt-2 max-w-[300px] rounded-lg border border-amber-200 bg-amber-50 p-2">
      <summary className="cursor-pointer text-[10px] font-semibold text-amber-900">Moderate attachment</summary>
      <form action={moderateConversationAttachmentAction} className="mt-2 space-y-2">
        <input type="hidden" name="attachmentId" value={attachmentId} />
        <label className="block text-[10px] font-semibold text-amber-950" htmlFor={"attachment-reason-" + attachmentId}>Reason for hiding this file</label>
        <input id={"attachment-reason-" + attachmentId} name="reason" required minLength={5} maxLength={300} placeholder="Enter a brief reason" className="min-h-9 w-full rounded-lg border border-amber-300 bg-white px-2 text-xs text-slate-800" />
        <button type="submit" className="min-h-9 rounded-lg bg-amber-800 px-3 text-[10px] font-bold text-white hover:bg-amber-900">Hide for all participants</button>
      </form>
    </details>
  );
}
