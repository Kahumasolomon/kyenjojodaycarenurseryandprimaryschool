"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";
import { useFormState } from "react-dom";
import { saveSettings, type SettingsState } from "./actions";\nimport PhotoCropper from "@/components/shared/PhotoCropper";

const initial: SettingsState = { error: null };
const MAX_LOGO_BYTES = 5 * 1024 * 1024;

export default function SettingsForm({
  initialValues,
}: {
  initialValues: Record<string, string>;
}) {
  const [state, action] = useFormState(saveSettings, initial);
  const [logoPath, setLogoPath] = useState(initialValues.logo_path ?? "/logo.png");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);\n  const [logoCropFile, setLogoCropFile] = useState<File | null>(null);\n  const [logoProgress, setLogoProgress] = useState(0);\n  const [preparedLogo, setPreparedLogo] = useState<File | null>(null);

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

  function handleLogoSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setLogoError("Choose a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError("The logo must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }
    setLogoCropFile(file);
    event.target.value = "";
  }

  async function uploadPreparedLogo(file: File) {
    setUploadingLogo(true);
    setLogoProgress(0);
    try {
      const blob = await upload("school-branding/school-logo.png", file, {
        access: "public",
        handleUploadUrl: "/api/admin/settings/logo/upload",
        contentType: "image/png",
        onUploadProgress: (event) => setLogoProgress(Math.round(event.percentage)),
      });
      setLogoPath(blob.url);
      setLogoError(null);
    } catch (error) {
      setLogoError(error instanceof Error ? error.message : "Logo upload failed. Please try again.");
    } finally {
      setUploadingLogo(false);
    }
  }
