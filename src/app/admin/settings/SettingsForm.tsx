"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";
import { useFormState } from "react-dom";
import { saveSettings, type SettingsState } from "./actions";
import PhotoCropper from "@/components/shared/PhotoCropper";
import { DEFAULT_ABOUT_SECTIONS, type AboutSection } from "@/lib/school-content";

const initial: SettingsState = { error: null };
const MAX_LOGO_BYTES = 5 * 1024 * 1024;

function readSections(value?: string): AboutSection[] {
  if (value) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.slice(0, 20).map((item, index) => ({
        id: typeof item?.id === "string" ? item.id : `section-${index + 1}`,
        title: typeof item?.title === "string" ? item.title : "",
        content: typeof item?.content === "string" ? item.content : "",
      }));
    } catch { /* use the starter headings */ }
  }
  return DEFAULT_ABOUT_SECTIONS;
}

export default function SettingsForm({ initialValues }: { initialValues: Record<string, string> }) {
  const [state, action] = useFormState(saveSettings, initial);
  const [logoPath, setLogoPath] = useState(initialValues.logo_path || "/logo.png");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoCropFile, setLogoCropFile] = useState<File | null>(null);
  const [logoProgress, setLogoProgress] = useState(0);
  const [preparedLogo, setPreparedLogo] = useState<File | null>(null);
  const [sections, setSections] = useState<AboutSection[]>(() => readSections(initialValues.about_sections));

  const field = (key: string, label: string, type = "text") => (
    <div className="min-w-0">
      <label htmlFor={key} className="block text-xs font-semibold text-slate-700">{label}</label>
      <input id={key} name={key} type={type} defaultValue={initialValues[key] ?? ""}
        className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
    </div>
  );

  function handleLogoSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setLogoError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setLogoError("Choose a JPG, PNG or WebP image."); event.target.value = ""; return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError("The logo must be 5 MB or smaller."); event.target.value = ""; return;
    }
    setLogoCropFile(file); event.target.value = "";
  }

  async function uploadPreparedLogo(file: File) {
    setPreparedLogo(file); setUploadingLogo(true); setLogoProgress(0);
    try {
      const blob = await upload("school-branding/school-logo.png", file, {
        access: "public", handleUploadUrl: "/api/admin/settings/logo/upload", contentType: "image/png",
        onUploadProgress: (event) => setLogoProgress(Math.round(event.percentage)),
      });
      setLogoPath(blob.url); setPreparedLogo(null); setLogoError(null);
    } catch (error) {
      setLogoError(error instanceof Error ? error.message : "Logo upload failed. Please try again.");
    } finally { setUploadingLogo(false); }
  }

  function updateSection(index: number, patch: Partial<AboutSection>) {
    setSections((current) => current.map((section, i) => i === index ? { ...section, ...patch } : section));
  }

  return (
    <form action={action} className="mt-5 space-y-3">
      <input type="hidden" name="about_sections" value={JSON.stringify(sections)} />
      {logoCropFile && <PhotoCropper file={logoCropFile} maxBytes={MAX_LOGO_BYTES} maxDimension={1800} aspectRatio={16 / 9} outputType="image/png" label="school logo" onCancel={() => setLogoCropFile(null)} onPrepared={(file) => { setLogoCropFile(null); void uploadPreparedLogo(file); }} />}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-sm font-bold text-slate-900">School identity</h2>
        <p className="mt-1 text-xs text-slate-500">One central name and motto used across the website.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {field("school_name", "School name")}
          {field("motto", "School motto (leave blank to hide)")}
          {field("location", "Location (e.g. Kyenjojo, Uganda)")}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-sm font-bold text-slate-900">About Us page content</h2>
            <p className="mt-1 text-xs text-slate-500">Edit the headings and write the information visitors should see. Empty sections stay hidden.</p></div>
          <button type="button" disabled={sections.length >= 20} onClick={() => setSections((items) => [...items, { id: `about-${Date.now()}`, title: "", content: "" }])}
            className="min-h-10 rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 disabled:opacity-50">Add section</button>
        </div>
        <div className="mt-4 space-y-4">
          {sections.map((section, index) => (
            <div key={section.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor={`about-title-${section.id}`} className="text-xs font-semibold text-slate-700">Section {index + 1} title</label>
                <button type="button" onClick={() => setSections((items) => items.filter((_, i) => i !== index))}
                  className="min-h-9 rounded-lg px-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">Remove</button>
              </div>
              <input id={`about-title-${section.id}`} value={section.title} maxLength={100} onChange={(event) => updateSection(index, { title: event.target.value })}
                placeholder="e.g. Our History" className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
              <label htmlFor={`about-content-${section.id}`} className="mt-3 block text-xs font-semibold text-slate-700">Content</label>
              <textarea id={`about-content-${section.id}`} value={section.content} maxLength={12000} rows={4} onChange={(event) => updateSection(index, { content: event.target.value })}
                placeholder="Write the information for this section…" className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
            </div>
          ))}
          {!sections.length && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">No About Us sections. Use Add section to create one.</p>}
        </div>
      </section>

      <details className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span><span className="block text-sm font-bold text-slate-900">Contact details</span><span className="mt-1 block text-xs text-slate-500">Phone, email and WhatsApp</span></span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition group-open:rotate-45" aria-hidden="true">＋</span>
        </summary>
        <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          {field("phone", "Phone", "tel")}{field("email", "Email", "email")}{field("whatsapp", "WhatsApp number", "tel")}
        </div>
      </details>

      <details className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span><span className="block text-sm font-bold text-slate-900">Online presence</span><span className="mt-1 block text-xs text-slate-500">Map and social media links</span></span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition group-open:rotate-45" aria-hidden="true">＋</span>
        </summary>
        <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          {field("map_url", "Google Maps URL (https://...)", "url")}{field("youtube", "YouTube URL", "url")}{field("tiktok", "TikTok URL", "url")}{field("facebook", "Facebook URL", "url")}
        </div>
      </details>

      <details className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span><span className="block text-sm font-bold text-slate-900">Branding</span><span className="mt-1 block text-xs text-slate-500">Upload the logo shown on the public website</span></span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition group-open:rotate-45" aria-hidden="true">＋</span>
        </summary>
        <div className="mt-4 border-t border-slate-100 pt-4">
          <input type="hidden" name="logo_path" value={logoPath} />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
              {logoPath ? <img src={logoPath} alt="Current school logo" className="max-h-full max-w-full object-contain" /> : <span className="text-xs text-slate-400">No logo</span>}
            </div>
            <div className="min-w-0">
              <label htmlFor="school-logo-file" className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100">{uploadingLogo ? "Uploading logo…" : "Choose logo"}</label>
              <input id="school-logo-file" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoSelect} disabled={uploadingLogo} className="sr-only" />
              <p className="mt-2 text-xs text-slate-500">Adjust and crop the logo before it is compressed and uploaded (maximum 5 MB).</p>
              {uploadingLogo && <div className="mt-2" role="status"><div className="flex justify-between text-xs text-slate-600"><span>Uploading logo</span><span>{logoProgress}%</span></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-indigo-600" style={{ width: logoProgress + "%" }} /></div></div>}
              {logoError && <p role="alert" className="mt-2 text-sm text-rose-700">{logoError}</p>}
              {preparedLogo && logoError && <button type="button" onClick={() => void uploadPreparedLogo(preparedLogo)} disabled={uploadingLogo} className="mt-2 min-h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 disabled:opacity-50">Retry logo upload</button>}
              {logoPath && !logoError && <p className="mt-2 break-all text-xs text-emerald-700">Logo selected. Save school settings to publish it.</p>}
            </div>
          </div>
        </div>
      </details>

      {state.error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{state.error}</p>}
      <div className="sticky bottom-2 z-10 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
        <button type="submit" disabled={uploadingLogo} className="min-h-12 w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 sm:w-auto">Save school settings</button>
      </div>
    </form>
  );
}
