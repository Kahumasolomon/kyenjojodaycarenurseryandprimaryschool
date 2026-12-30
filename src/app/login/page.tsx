"use client";

import { useFormState } from "react-dom";
import { useEffect, useState } from "react";
import { genericLoginAction, type LoginState } from "./actions";
import { school } from "@/lib/content";

const initial: LoginState = { error: null };

export default function LoginPage({ searchParams }: { searchParams?: { registered?: string; passwordReset?: string } }) {
  const [state, formAction] = useFormState(genericLoginAction, initial);
  const [showPassword, setShowPassword] = useState(false);
  const [motto, setMotto] = useState(school.motto);

  useEffect(() => {
    let active = true;
    fetch("/api/public-settings", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (active && typeof data?.motto === "string") setMotto(data.motto); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  return (
    <main className="mx-auto min-h-[70dvh] max-w-md px-3 py-10 sm:px-4 sm:py-16">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h1 className="font-serif text-2xl font-bold text-primary">Portal Login</h1>
      <p className="mt-1 text-xs font-semibold text-indigo-700">{motto}</p>
      <p className="mt-1 text-sm text-gray-600">
        Sign in to access your dashboard. Parents can use their email address or any linked learner's admission number.
      </p>
      {searchParams?.registered === "1" && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">Your parent registration is complete. You can now sign in.</p>}
      {searchParams?.passwordReset === "1" && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">Your password has been updated. Sign in with your new password.</p>}
      <form action={formAction} onSubmit={(event) => { const field = event.currentTarget.elements.namedItem("mobileFirst") as HTMLInputElement | null; if (field) field.value = window.matchMedia("(max-width: 1023px)").matches ? "1" : "0"; }} className="mt-6 space-y-4">
        <input type="hidden" name="mobileFirst" value="0" />
        <div>
          <label htmlFor="login-identifier" className="block text-sm font-semibold text-gray-700">Email or learner admission number (parents)</label>
          <input id="login-identifier" name="identifier" type="text" autoComplete="username" required autoCapitalize="none" spellCheck={false} placeholder="Enter email or learner admission number" className="mt-1 min-h-12 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
        <div>
          <label htmlFor="login-password" className="block text-sm font-semibold text-gray-700">Password</label>
          <input id="login-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required className="mt-1 min-h-12 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
          <button type="button" onClick={() => setShowPassword((value) => !value)} className="mt-1 text-xs font-semibold text-primary">{showPassword ? "Hide password" : "Show password"}</button>
        </div>
        {state.error && <p role="alert" aria-live="assertive" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">{state.error}</p>}
        <button type="submit" className="min-h-12 w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
          Sign in
        </button>
      </form>

      <div className="mt-5 space-y-3 text-center text-sm">
        <p>
          <a href="/register-parent" className="font-semibold text-primary underline underline-offset-2">
            Register as a Parent
          </a>
        </p>
        <p>
          <a href="/forgot-password" className="font-medium text-primary underline underline-offset-2">
            Forgot your password?
          </a>
        </p>
      </div>
      </section>
    </main>
  );
}
