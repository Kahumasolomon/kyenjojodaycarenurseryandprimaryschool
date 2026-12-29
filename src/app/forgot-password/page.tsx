"use client";

import { useFormState } from "react-dom";
import { requestPasswordResetAction, type ForgotPasswordState } from "./actions";
import { school } from "@/lib/content";

const initial: ForgotPasswordState = { message: "", error: null };

export default function ForgotPasswordPage() {
  const [state, formAction] = useFormState(requestPasswordResetAction, initial);
  return (
    <main className="mx-auto min-h-[70dvh] max-w-md px-3 py-10 sm:px-4 sm:py-16">
      <h1 className="font-serif text-2xl font-bold text-primary">Recover your password</h1>
      <p className="mt-1 text-xs font-semibold text-indigo-700">{school.motto}</p>
      <p className="mt-2 text-sm text-gray-600">Enter the email address linked to your parent portal account. If it matches an active parent account, we will send a one-time reset link. If you can no longer access that email, contact the school office for identity verification and help restoring access.</p>
      <form action={formAction} className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className="mt-1 min-h-12 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
        {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
        {state.message && <p role="status" className="text-sm text-green-700">{state.message}</p>}
        <button type="submit" className="min-h-12 w-full rounded-xl bg-primary px-4 py-3 font-semibold text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">Send recovery email</button>
      </form>
      <p className="mt-5 text-center text-sm"><a href="/login" className="text-primary underline">Back to login</a></p>
    </main>
  );
}
