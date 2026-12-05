"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { saveSettings, type SettingsState } from "./actions";

const initial: SettingsState = { error: null, success: false };

export default function SettingsForm({
  initialValues,
}: {
  initialValues: Record<string, string>;
}) {
  const [state, action] = useFormState(saveSettings, initial);
  const router = useRouter();

  // Refresh the page data when save is successful
  useEffect(() => {
    if (state?.success) {
      router.refresh();
    }
  }, [state?.success, router]);

  const field = (key: string, label: string, type = "text") => (
    <div>
      <label htmlFor={key} className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        id={key}
        name={key}
        type={type}
        defaultValue={initialValues[key] ?? ""}
        className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
      />
    </div>
  );

  return (
    <form action={action} className="mt-6 space-y-4">
      {state?.success && (
        <p className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800">
          Settings saved successfully.
        </p>
      )}
      {field("school_name", "School name")}
      {field("motto", "Motto")}
      {field("location", "Location (e.g. Kyenjojo, Uganda)")}
      {field("phone", "Phone", "tel")}
      {field("email", "Email", "email")}
      {field("whatsapp", "WhatsApp number")}
      {field("map_url", "Google Maps URL (https://...)", "url")}
      {field("youtube", "YouTube URL", "url")}
      {field("tiktok", "TikTok URL", "url")}
      {field("facebook", "Facebook URL", "url")}
      {field("logo_path", "Logo path (e.g. /uploads/logo.png)")}
      
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      
      <button
        type="submit"
        className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
      >
        Save settings
      </button>
    </form>
  );
}