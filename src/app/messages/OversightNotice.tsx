import { acknowledgeOversightNoticeAction } from "./actions";

export default function OversightNotice({ acknowledgedAt }: { acknowledgedAt: Date | null }) {
  if (acknowledgedAt) return null;
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/65 p-4" role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="oversight-notice-title" className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">School privacy notice</p>
        <h2 id="oversight-notice-title" className="mt-2 text-xl font-bold text-slate-900">About authorised conversation oversight</h2>
        <p className="mt-3 text-sm leading-6 text-slate-700">The school has authorised the Admin and Head Teacher to review eligible private conversations between Parents, Teachers and the Bursar when there is a legitimate school reason.</p>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600">
          <li>Oversight access is limited to authorised Admin and Head Teacher accounts.</li>
          <li>Every search and every conversation opened is recorded in the school audit log with the reason for access.</li>
          <li>Oversight is read-only. It cannot silently edit or delete participants' messages.</li>
        </ul>
        <form action={acknowledgeOversightNoticeAction} className="mt-5">
          <button type="submit" className="min-h-11 w-full rounded-xl bg-indigo-700 px-4 text-sm font-bold text-white hover:bg-indigo-800">I understand</button>
        </form>
      </section>
    </div>
  );
}
