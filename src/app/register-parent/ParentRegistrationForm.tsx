"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useFormState } from "react-dom";
import PhotoCropper from "@/components/shared/PhotoCropper";
import LocationFields from "@/components/shared/LocationFields";
import { lookupParentRegistrationAction, registerParentAction, type ParentRegistrationState } from "./actions";

const initial: ParentRegistrationState = { error: null, success: false };

type SecurityQuestion = { id: string; prompt: string };

export default function ParentRegistrationForm({ securityQuestions }: { securityQuestions: SecurityQuestion[] }) {
  const [lookup, setLookup] = useState<{ error: string | null; learner: { name: string; admissionNo: string; classLevel: string; stream: string | null; photoDataUrl: string | null } | null }>({ error: null, learner: null });
  const [verified, setVerified] = useState(false);
  const [verifiedInput, setVerifiedInput] = useState({ admissionNo: "", dateOfBirth: "", parentName: "", phone: "" });
  const [state, formAction] = useFormState(registerParentAction, initial);
  const [busy, setBusy] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (!state.success) return;
    const timeout = window.setTimeout(() => window.location.assign("/login?registered=1"), 4500);
    return () => window.clearTimeout(timeout);
  }, [state.success]);

  async function findLearner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setLookup({ error: null, learner: null });
    setVerified(false);
    const formData = new FormData(event.currentTarget);
    const input = {
      admissionNo: String(formData.get("admissionNo") || ""),
      dateOfBirth: String(formData.get("dateOfBirth") || ""),
      parentName: String(formData.get("parentName") || ""),
      phone: String(formData.get("phone") || ""),
    };
    try {
      const result = await lookupParentRegistrationAction(formData);
      setLookup(result);
      setVerified(Boolean(result.learner));
      if (result.learner) setVerifiedInput(input);
    } finally {
      setBusy(false);
    }
  }

  function acceptPrepared(file: File) {
    setPhotoPreview((previous) => { if (previous) URL.revokeObjectURL(previous); return URL.createObjectURL(file); });
    if (photoInputRef.current) {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      photoInputRef.current.files = transfer.files;
    }
    setCropFile(null);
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
          <p className="text-sm text-gray-600">Your account becomes active immediately after the school-record details are matched. Your email is used as your login ID, not for verification.</p>
          <input type="hidden" name="admissionNo" value={verifiedInput.admissionNo} />
          <input type="hidden" name="dateOfBirth" value={verifiedInput.dateOfBirth} />
          <input type="hidden" name="parentName" value={verifiedInput.parentName} />
          <input type="hidden" name="phone" value={verifiedInput.phone} />
          <input type="hidden" name="securityQuestionOne" value={securityQuestions[0].id} />
          <input type="hidden" name="securityQuestionTwo" value={securityQuestions[1].id} />
          <label className="block text-sm font-medium text-gray-700">Email address
            <input name="email" type="email" required autoComplete="email" placeholder="Choose an email address to use as your login ID" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" /></label>
          <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
            <h3 className="text-sm font-semibold text-gray-900">Set up your two password-recovery questions</h3>
            <p className="text-xs leading-5 text-gray-600">If you forget your password, the school will verify your learner and registered parent details, then ask these two questions. Remember your answers exactly. They are stored as secure one-way hashes.</p>
            <label className="block text-sm font-medium text-gray-700">{securityQuestions[0].prompt}
              <input name="securityAnswerOne" required minLength={3} maxLength={100} autoComplete="off" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2" /></label>
            <label className="block text-sm font-medium text-gray-700">{securityQuestions[1].prompt}
              <input name="securityAnswerTwo" required minLength={3} maxLength={100} autoComplete="off" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2" /></label>
          </div>
          <div className="space-y-3 rounded-xl border border-slate-200 p-3"><h3 className="text-sm font-semibold text-gray-900">Home location (optional)</h3><p className="text-xs text-gray-600">Choose your country and, if you live in Uganda, select your district, sub-county, parish and village. You can type a location if it is not listed.</p><LocationFields idPrefix="parent-registration-location" /></div>
          <div className="space-y-2 rounded-xl border border-slate-200 p-3">
            <h3 className="text-sm font-semibold text-gray-900">Your profile photo (optional)</h3>
            <p className="text-xs text-gray-600">Choose or take your own photo. It will be saved to your parent account using the school's existing private profile-photo system. Your child's verified photo remains separate.</p>
            {cropFile && <PhotoCropper file={cropFile} maxBytes={100 * 1024} maxDimension={900} aspectRatio={1} label="parent profile photo" onCancel={() => setCropFile(null)} onPrepared={acceptPrepared} />}
            <input ref={photoInputRef} name="profilePhoto" type="file" accept="image/jpeg" className="hidden" />
            <label className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700">
              Choose or take profile photo
              <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) setCropFile(file); }} />
            </label>
            {photoPreview && <div className="flex items-center gap-3"><img src={photoPreview} alt="Parent profile photo preview" className="h-16 w-16 rounded-full object-cover" /><p className="text-xs text-emerald-700">Cropped and compressed. Ready to save with your account.</p></div>}
          </div>
          <label className="block text-sm font-medium text-gray-700">Create password
            <input name="password" type={showPassword ? "text" : "password"} required minLength={10} autoComplete="new-password" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
            <button type="button" onClick={() => setShowPassword((value) => !value)} className="mt-1 text-xs font-semibold text-primary">{showPassword ? "Hide password" : "Show password"}</button>
          </label>
          <label className="block text-sm font-medium text-gray-700">Confirm password
            <input name="confirmPassword" type={showConfirmPassword ? "text" : "password"} required minLength={10} autoComplete="new-password" className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
            <button type="button" onClick={() => setShowConfirmPassword((value) => !value)} className="mt-1 text-xs font-semibold text-primary">{showConfirmPassword ? "Hide password" : "Show password"}</button>
          </label>
          {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
          {state.success && <div role="status" aria-live="polite" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><p className="font-bold">Parent registration successful</p><p className="mt-1">{state.message}</p><p className="mt-2 text-xs">Returning to login in a few seconds…</p></div>}
          <button type="submit" disabled={state.success} className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Create parent account</button>
        </form>
      )}
    </div>
  );
}
