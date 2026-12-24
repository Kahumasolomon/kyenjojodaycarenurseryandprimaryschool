"use client";

import { useFormState } from "react-dom";
import { saveSettings, type SettingsState } from "./actions";

const initial: SettingsState = { error: null };

export default function SettingsForm({
  initialValues,
}: {
  initialValues: Record<string, string>;
}) {
  const [state, action] = useFormState(saveSettings, initial);

  const field = (key: string, label: string, type = "text") => (
    <div className="min-w-0">
      <label htmlFor={key} className="block text-xs font-semibold text-slate-700">
        {label}
      </label>
      <input
        id={key}
        name={key}
        type={type}
        defaultValue={initialValues[key] ?? ""}
        className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
      />
    </div>
  );

  return (
    <form action={action} className="mt-5 space-y-3">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4">
          <h2 className="text-sm font-bold text-slate-900">School identity</h2>
          <p className="mt-1 text-xs text-slate-500">The name and motto shown across the public website.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("school_name", "School name")}
          {field("motto", "Motto")}
          {field("location", "Location (e.g. Kyenjojo, Uganda)")}
        </div>
      </section>

      <details className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block text-sm font-bold text-slate-900">Contact details</span>
            <span className="mt-1 block text-xs text-slate-500">Phone, email and WhatsApp</span>
          </span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition group-open:rotate-45" aria-hidden="true">＋</span>
        </summary>
        <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          {field("phone", "Phone", "tel")}
          {field("email", "Email", "email")}
          {field("whatsapp", "WhatsApp number", "tel")}
        </div>
      </details>

      <details className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block text-sm font-bold text-slate-900">Online presence</span>
            <span className="mt-1 block text-xs text-slate-500">Map and social media links</span>
          </span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition group-open:rotate-45" aria-hidden="true">＋</span>
        </summary>
        <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          {field("map_url", "Google Maps URL (https://...)", "url")}
          {field("youtube", "YouTube URL", "url")}
          {field("tiktok", "TikTok URL", "url")}
          {field("facebook", "Facebook URL", "url")}
        </div>
      </details>

      <details className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block text-sm font-bold text-slate-900">Branding</span>
            <span className="mt-1 block text-xs text-slate-500">Public website logo location</span>
          </span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition group-open:rotate-45" aria-hidden="true">＋</span>
        </summary>
        <div className="mt-4 border-t border-slate-100 pt-4">
          {field("logo_path", "Logo path (e.g. /logo.png)")}
        </div>
      </details>

      {state.error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
          {state.error}
        </p>
      )}

      <div className="sticky bottom-2 z-10 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
        <button
          type="submit"
          className="min-h-12 w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 sm:w-auto"
        >
          Save school settings
        </button>
      </div>
    </form>
  );
}
