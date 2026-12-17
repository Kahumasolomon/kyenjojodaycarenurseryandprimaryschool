"use client";

import { useFormState } from "react-dom";
import { sendMessageAction, submitComplaintAction } from "@/app/parent/actions";
import { useEffect, useRef } from "react";

export function ParentMessageForm({ staff }: { staff: { id: string; name: string; role: string }[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useFormState(sendMessageAction, { success: false, error: null });

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state?.success]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      {state?.success && <p className="text-xs text-green-600 font-bold bg-green-50 p-2 rounded">Message sent successfully!</p>}
      {state?.error && <p className="text-xs text-red-600 font-bold bg-red-50 p-2 rounded">{state.error}</p>}
      
      <select name="receiverId" required className="w-full rounded border p-2 text-sm">
        <option value="">Select Recipient...</option>
        {staff.map(s => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
      </select>
      <textarea name="content" placeholder="Type your message here..." required rows={3} className="w-full rounded border p-2 text-sm" />
      <button type="submit" className="bg-primary text-white px-4 py-2 rounded text-sm font-semibold w-full hover:bg-primary-dark">Send Message</button>
    </form>
  );
}

export function ParentComplaintForm({ recipients }: { recipients: { id: string; name: string; role: string; isHeadTeacher?: boolean }[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useFormState(submitComplaintAction, { success: false, error: null });

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state?.success]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      {state?.success && <p className="rounded bg-green-50 p-2 text-xs font-bold text-green-700">Complaint sent in Messages. The school also records a complaint ticket for follow-up.</p>}
      {state?.error && <p className="rounded bg-red-50 p-2 text-xs font-bold text-red-600">{state.error}</p>}
      <label className="block text-xs font-semibold text-gray-600">
        Send complaint to
        <select name="receiverId" required defaultValue="" className="mt-1 w-full rounded border p-2 text-sm">
          <option value="" disabled>Select Admin or teacher…</option>
          {recipients.map((recipient) => (
            <option key={recipient.id} value={recipient.id}>{recipient.name} ({recipient.isHeadTeacher ? "Head Teacher" : recipient.role})</option>
          ))}
        </select>
      </label>
      <input name="subject" maxLength={150} placeholder="Subject (e.g. learner support, fees)" required className="w-full rounded border p-2 text-sm" />
      <textarea name="description" maxLength={3500} placeholder="Explain the concern…" required rows={4} className="w-full rounded border p-2 text-sm" />
      <button type="submit" disabled={!recipients.length} className="w-full rounded bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">Send complaint</button>
      {!recipients.length && <p className="text-xs text-gray-500">No permitted school contacts are currently available. Please contact the school office.</p>}
    </form>
  );
}
