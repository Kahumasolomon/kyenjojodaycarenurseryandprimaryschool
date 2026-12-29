"use client";

import { useState } from "react";
import { changeParentPasswordAction } from "./actions";

export default function ParentChangePasswordForm() {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  return (
    <form action={changeParentPasswordAction} className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
      <label className="block text-sm font-medium">Current password
        <input name="currentPassword" type={showCurrent ? "text" : "password"} autoComplete="current-password" required className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
        <button type="button" onClick={() => setShowCurrent((value) => !value)} className="mt-1 text-xs font-semibold text-primary">{showCurrent ? "Hide password" : "Show password"}</button>
      </label>
      <label className="block text-sm font-medium">New password
        <input name="newPassword" type={showNew ? "text" : "password"} autoComplete="new-password" minLength={8} required className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
        <button type="button" onClick={() => setShowNew((value) => !value)} className="mt-1 text-xs font-semibold text-primary">{showNew ? "Hide password" : "Show password"}</button>
      </label>
      <label className="block text-sm font-medium">Confirm new password
        <input name="confirmPassword" type={showConfirm ? "text" : "password"} autoComplete="new-password" minLength={8} required className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2" />
        <button type="button" onClick={() => setShowConfirm((value) => !value)} className="mt-1 text-xs font-semibold text-primary">{showConfirm ? "Hide password" : "Show password"}</button>
      </label>
      <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">Update Password</button>
    </form>
  );
}
