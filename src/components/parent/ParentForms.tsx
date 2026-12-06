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

export function ParentComplaintForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useFormState(submitComplaintAction, { success: false, error: null });

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state?.success]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      {state?.success && <p className="text-xs text-green-600 font-bold bg-green-50 p-2 rounded">Complaint submitted successfully!</p>}
      {state?.error && <p className="text-xs text-red-600 font-bold bg-red-50 p-2 rounded">{state.error}</p>}
      
      <input name="subject" placeholder="Subject (e.g. Bullying, Fees)" required className="w-full rounded border p-2 text-sm" />
      <textarea name="description" placeholder="Explain the issue..." required rows={3} className="w-full rounded border p-2 text-sm" />
      <button type="submit" className="bg-red-600 text-white px-4 py-2 rounded text-sm font-semibold w-full hover:bg-red-700">Submit Ticket</button>
    </form>
  );
}