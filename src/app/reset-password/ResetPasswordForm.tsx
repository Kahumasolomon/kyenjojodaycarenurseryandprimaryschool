"use client";

import { useFormState } from "react-dom";
import { resetPasswordAction, type ResetPasswordState } from "./actions";

const initial: ResetPasswordState = { error: null };

export default function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useFormState(resetPasswordAction, initial);
  return (
    <form action={formAction} className="mt-6 space-y-4 rounded-lg border border-gray-200 bg-white p-5">
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
      </div>
      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">Confirm new password</label>
        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
      </div>
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" disabled={!token} className="w-full rounded bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark disabled:opacity-50">Update password</button>
    </form>
  );
}
