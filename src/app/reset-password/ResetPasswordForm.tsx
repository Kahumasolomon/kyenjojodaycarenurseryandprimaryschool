"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import { resetPasswordAction, type ResetPasswordState } from "./actions";

const initial: ResetPasswordState = { error: null };

export default function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useFormState(resetPasswordAction, initial);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  return (
    <form action={formAction} className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700">New password</label>
        <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} required className="mt-1 min-h-12 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        <button type="button" onClick={() => setShowPassword((value) => !value)} className="mt-1 text-xs font-semibold text-primary">{showPassword ? "Hide password" : "Show password"}</button>
      </div>
      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">Confirm new password</label>
        <input id="confirmPassword" name="confirmPassword" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" minLength={8} required className="mt-1 min-h-12 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        <button type="button" onClick={() => setShowConfirmPassword((value) => !value)} className="mt-1 text-xs font-semibold text-primary">{showConfirmPassword ? "Hide password" : "Show password"}</button>
      </div>
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" disabled={!token} className="min-h-12 w-full rounded-xl bg-primary px-4 py-3 font-semibold text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">Update password</button>
    </form>
  );
}
