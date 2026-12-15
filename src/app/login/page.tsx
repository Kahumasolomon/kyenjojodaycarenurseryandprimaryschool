"use client";

import { useFormState } from "react-dom";
import { genericLoginAction, type LoginState } from "./actions";

const initial: LoginState = { error: null };

export default function LoginPage() {
  const [state, formAction] = useFormState(genericLoginAction, initial);

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-serif text-2xl font-bold text-primary">Portal Login</h1>
      <p className="mt-1 text-sm text-gray-600">
        Sign in to access your dashboard.
      </p>
      <form action={formAction} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Email</label>
          <input name="email" type="email" required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Password</label>
          <input name="password" type="password" required className="mt-1 w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button type="submit" className="w-full rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
          Sign in
        </button>
      </form>

      <div className="mt-5 text-center text-sm">
        <a href="/forgot-password" className="font-medium text-primary underline underline-offset-2">
          Forgot your password?
        </a>
      </div>
    </main>
  );
}