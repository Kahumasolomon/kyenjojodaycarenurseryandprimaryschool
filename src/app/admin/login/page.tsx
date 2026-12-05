"use client";

import { useFormState } from "react-dom";
import { loginAction, type LoginState } from "./actions";

const initial: LoginState = { error: null };

export default function LoginPage() {
  const [state, formAction] = useFormState(loginAction, initial);

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-serif text-2xl font-bold text-primary">Admin Sign In</h1>
      <p className="mt-1 text-sm text-gray-600">
        Authorised staff only. Login attempts are logged.
      </p>
      <form action={formAction} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="username"
            className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
          />
        </div>
        {state.error && <p className="text-sm text-red-600" role="alert">{state.error}</p>}
        <button
          type="submit"
          className="w-full rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          Sign in
        </button>
      </form>
    </main>
  );
}