"use client";

import { useState } from "react";
import PasswordInput from "@/components/shared/PasswordInput";
import LocationFields, { type LocationValues } from "@/components/shared/LocationFields";
import { useRouter } from "next/navigation";
import { changeUserStatusAction, resetPasswordAction, updateUserAccountAction } from "@/app/admin/users/actions";

type Props = {
  userId: string;
  name: string;
  email: string;
  status: string;
  isCurrentUser: boolean;
  location: LocationValues;
};

type Mode = "edit" | "password" | "status" | null;

export default function UserAccountActions({ userId, name, email, status, isCurrentUser, location }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const [nextName, setNextName] = useState(name);
  const [nextEmail, setNextEmail] = useState(email);
  const [locationValues, setLocationValues] = useState<LocationValues>(location);
  const [newPassword, setNewPassword] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function open(next: Mode) {
    setError("");
    setAdminPassword("");
    setNewPassword("");
    setNextName(name);
    setNextEmail(email);
    setLocationValues(location);
    setMode(next);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !mode) return;
    setBusy(true);
    setError("");
    try {
      const data = new FormData();
      data.set("userId", userId);
      data.set("adminPassword", adminPassword);
      let result;
      if (mode === "edit") {
        data.set("name", nextName);
        data.set("email", nextEmail);
        for (const [key, value] of Object.entries(locationValues)) data.set(key, value || "");
        result = await updateUserAccountAction(data);
      } else if (mode === "password") {
        data.set("newPassword", newPassword);
        result = await resetPasswordAction(data);
      } else {
        data.set("nextStatus", status === "ACTIVE" ? "DISABLED" : "ACTIVE");
        result = await changeUserStatusAction(data);
      }
      if (!result.success) {
        setError(result.error || "The change could not be completed.");
        return;
      }
      setMode(null);
      router.refresh();
    } catch {
      setError("The request could not be completed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={isCurrentUser} onClick={() => open("edit")} className="min-h-11 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40">Edit details</button>
        <button type="button" disabled={isCurrentUser} onClick={() => open("password")} className="min-h-11 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40">Reset password</button>
        <button type="button" disabled={isCurrentUser} onClick={() => open("status")} className={`min-h-11 rounded-lg border px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 ${status === "ACTIVE" ? "border-rose-200 text-rose-700 hover:bg-rose-50" : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"}`}>{status === "ACTIVE" ? "Deactivate" : "Reactivate"}</button>
      </div>

      {mode && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setMode(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="account-action-title" className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Sensitive account action</p>
                <h2 id="account-action-title" className="mt-1 text-xl font-bold text-slate-900">
                  {mode === "edit" ? "Edit account details" : mode === "password" ? "Reset account password" : status === "ACTIVE" ? "Deactivate account?" : "Reactivate account?"}
                </h2>
              </div>
              <button type="button" disabled={busy} onClick={() => setMode(null)} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">✕</button>
            </div>

            {mode === "status" && (
              <div className={`mb-4 rounded-xl border p-3 text-sm leading-6 ${status === "ACTIVE" ? "border-rose-200 bg-rose-50 text-rose-900" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}>
                {status === "ACTIVE"
                  ? "This person will no longer be able to sign in. Their teacher assignments, learner links, marks, attendance, messages and other school records will be preserved. You can reactivate the account later."
                  : "This will restore the person's ability to sign in using their existing account. Their linked school records remain unchanged."}
              </div>
            )}
            {mode === "password" && <p className="mb-4 text-sm text-slate-600">The account's current password will be replaced. Existing sessions will be signed out.</p>}
            {mode === "edit" && <p className="mb-4 text-sm text-slate-600">This updates the shared account identity used across the school system. The person's role and linked records will not change.</p>}

            <form onSubmit={submit} className="space-y-3">
              {mode === "edit" && <>
                <label className="block text-sm font-semibold text-slate-700">Full name
                  <input value={nextName} onChange={(e) => setNextName(e.target.value)} required maxLength={100} className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base font-normal" />
                </label>
                <label className="block text-sm font-semibold text-slate-700">Email address
                  <input type="email" value={nextEmail} onChange={(e) => setNextEmail(e.target.value)} required className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base font-normal" />
                </label>
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="mb-3 text-sm font-semibold text-slate-700">Home location (optional)</p>
                  <LocationFields idPrefix="user-account-location" value={locationValues} onChange={setLocationValues} />
                </div>
              </>}
              {mode === "password" && <label className="block text-sm font-semibold text-slate-700">New password
                <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={8} autoComplete="new-password" required className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base font-normal" placeholder="At least 8 characters" />
              </label>}
              <label className="block text-sm font-semibold text-slate-700">Confirm with your administrator password
                <PasswordInput value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} autoComplete="current-password" required className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base font-normal" placeholder="Your current admin password" />
              </label>
              {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button type="button" disabled={busy} onClick={() => setMode(null)} className="min-h-12 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700">Cancel</button>
                <button type="submit" disabled={busy || (mode === "password" && newPassword.length < 8)} className={`min-h-12 rounded-xl px-4 text-sm font-bold text-white disabled:opacity-60 ${mode === "status" && status === "ACTIVE" ? "bg-rose-600 hover:bg-rose-700" : "bg-indigo-600 hover:bg-indigo-700"}`}>{busy ? "Please wait…" : mode === "edit" ? "Save account details" : mode === "password" ? "Reset password" : status === "ACTIVE" ? "Deactivate account" : "Reactivate account"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
