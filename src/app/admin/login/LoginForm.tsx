"use client";

import { useFormState } from "react-dom";
import PasswordInput from "@/components/shared/PasswordInput";
import { loginAction, type LoginState } from "./actions";

const initial: LoginState = { error: null };

export default function LoginForm() {
  const [state, formAction] = useFormState(loginAction, initial);

  return (
    <form action={formAction} onSubmit={(event) => { const field = event.currentTarget.elements.namedItem("mobileFirst") as HTMLInputElement | null; if (field) field.value = window.matchMedia("(max-width: 1023px)").matches ? "1" : "0"; }} className="mt-6 space-y-4">
      <input type="hidden" name="mobileFirst" value="0" />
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
        <PasswordInput
          id="password"
          name="password"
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
  );
}