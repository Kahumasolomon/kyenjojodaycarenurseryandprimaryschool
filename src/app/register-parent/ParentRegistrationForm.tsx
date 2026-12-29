"use client";

import { useState, type FormEvent } from "react";
import { useFormState } from "react-dom";
import { lookupParentRegistrationAction, registerParentAction, type ParentRegistrationState } from "./actions";

const initial: ParentRegistrationState = { error: null, success: false };

export default function ParentRegistrationForm() {
  const [lookup, setLookup] = useState<{ error: string | null; learner: { name: string; admissionNo: string; classLevel: string; stream: string | null; photoDataUrl: string | null } | null }>({ error: null, learner: null });
  const [verified, setVerified] = useState(false);
  const [verifiedInput, setVerifiedInput] = useState({ admissionNo: "", dateOfBirth: "", parentName: "", phone: "" });
  const [state, formAction] = useFormState(registerParentAction, initial);
  const [busy, setBusy] = useState(false);

  async function findLearner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setLookup({ error: null, learner: null });
    const formData = new FormData(event.currentTarget);
    const input = {
      admissionNo: String(formData.get("admissionNo") || ""),
      dateOfBirth: String(formData.get("dateOfBirth") || ""),
      parentName: String(formData.get("parentName") || ""),
      phone: String(formData.get("phone") || ""),
    };
    const result = await lookupParentRegistrationAction(formData);
    setLookup(result);
    setVerified(Boolean(result.learner));
    if (result.learner) setVerifiedInput(input);
    setBusy(false);
  }

  return (
    <div className="space-y-5">
      <form onSubmit={findLearner} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div>
          <h2 className="font-semibold text-gray-900">Step 1: Verify your child</h2>
          <p className="mt-1 text-sm text-gray-600">Use the details recorded by the school during admission. Your child’s photo is shown only after the details match.</p>
        </div>
        <label className="block text-sm font-medium text-gray-700">Learner school admission number
          <input name="admissionNo" required placeholder="e.g. KDC001" autoComplete="off" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
        <label className="block text-sm font-medium text-gray-700">Learner date of birth
          <input name="dateOfBirth" type="date" required className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
        <label className="block text-sm font-medium text-gray-700">Parent / guardian full name (as given to the school)
          <input name="parentName" required autoComplete="name" placeholder="Enter your full name" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
        <label className="block text-sm font-medium text-gray-700">Registered contact number
          <input name="phone" type="tel" inputMode="numeric" maxLength={10} pattern="[0-9]{10}" required placeholder="10-digit phone number recorded by the school" autoComplete="tel" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
        {lookup.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{lookup.error}</p>}
        <button type="submit" disabled={busy} className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Checking details…" : "Find learner"}</button>
        {lookup.learner && (
          <div className="flex items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            {lookup.learner.photoDataUrl ? <img src={lookup.learner.photoDataUrl} alt="Verified learner photo from the school admission record" className="h-20 w-20 rounded-lg object-cover" /> : <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-white text-xs text-gray-500">No photo</div>}
            <div className="min-w-0 text-sm">
              <p className="font-semibold text-emerald-900">Learner details matched</p>
              <p className="font-medium text-gray-900">{lookup.learner.name}</p>
              <p className="text-gray-600">Admission: {lookup.learner.admissionNo} · {lookup.learner.classLevel}{lookup.learner.stream ? " " + lookup.learner.stream : ""}</p>
            </div>
          </div>
        )}
      </form>

      {verified && lookup.learner && (
        <form action={formAction} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="font-semibold text-gray-900">Step 2: Create your parent portal login</h2>
          <p className="text-sm text-gray-600">Your account becomes active immediately after the school-record details are matched. No SMS code or email verification link is required. The email address is used only as your login ID.</p>
          <input type="hidden" name="admissionNo" value={verifiedInput.admissionNo} />
          <input type="hidden" name="dateOfBirth" value={verifiedInput.dateOfBirth} />
          <input type="hidden" name="parentName" value={verifiedInput.parentName} />
          <input type="hidden" name="phone" value={verifiedInput.phone} />
          <label className="block text-sm font-medium text-gray-700">Email address
            <input name="email" type="email" required autoComplete="email" placeholder="Choose an email address to use as your login ID" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
          <label className="block text-sm font-medium text-gray-700">Create password
            <input name="password" type="password" required minLength={10} autoComplete="new-password" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
          <label className="block text-sm font-medium text-gray-700">Confirm password
            <input name="confirmPassword" type="password" required minLength={10} autoComplete="new-password" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
          {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
          {state.success && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{state.message}</p>}
          <button type="submit" disabled={state.success} className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Create parent account</button>
        </form>
      )}
    </div>
  );
}
