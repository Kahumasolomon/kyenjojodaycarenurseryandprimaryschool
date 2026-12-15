"use client";

import { useSearchParams } from "next/navigation";
import { useFormState } from "react-dom";
import { resetPasswordAction, type ResetPasswordState } from "./actions";

const initial: ResetPasswordState = { error: null };

export default function ResetPasswordPage() {
  const token = useSearchParams().get("token") || "";
  const [state, formAction] = useFormState(resetPasswordAction, initial);
  return (
    <main className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="font-serif text-2xl font-bold text-primary">Choose a new password</h1>
      <p className="mt-2 text-sm text-gray-600">Your new password must be at least 8 characters long.</p>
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
      <p className="mt-5 text-center text-sm"><a href="/login" className="text-primary underline">Back to login</a></p>
    </main>
  );
}
