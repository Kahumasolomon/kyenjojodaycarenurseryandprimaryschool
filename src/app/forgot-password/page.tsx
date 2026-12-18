"use client";

import { useFormState } from "react-dom";
import { requestPasswordResetAction, type ForgotPasswordState } from "./actions";

const initial: ForgotPasswordState = { message: "", error: null };

export default function ForgotPasswordPage() {
  const [state, formAction] = useFormState(requestPasswordResetAction, initial);
  return (
    <main className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <h1 className="font-serif text-2xl font-bold text-primary">Recover your password</h1>
      <p className="mt-2 text-sm text-gray-600">Enter the email address linked to your parent portal account. If it matches an active parent account, we will send a reset link.</p>
      <form action={formAction} className="mt-6 space-y-4 rounded-lg border border-gray-200 bg-white p-5">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
        {state.message && <p role="status" className="text-sm text-green-700">{state.message}</p>}
        <button type="submit" className="w-full rounded bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark">Send recovery email</button>
      </form>
      <p className="mt-5 text-center text-sm"><a href="/login" className="text-primary underline">Back to login</a></p>
    </main>
  );
}
