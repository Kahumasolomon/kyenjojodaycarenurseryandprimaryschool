"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ResumeAdmissionApplication() {
  const router = useRouter();
  const [applicationNo, setApplicationNo] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function continueApplication(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const number = applicationNo.trim().toUpperCase();
    const code = accessCode.trim();
    if (!/^TMP-\\d{4}-[A-F0-9]{8}$/.test(number)) {
      setError("Enter the temporary application number in the format TMP-2026-XXXXXXXX.");
      return;
    }
    if (code.length < 20 || code.length > 100) {
      setError("Enter the private access code printed on your application document.");
      return;
    }
    setError("");
    setBusy(true);
    router.push(`/admissions?applicationNo=${encodeURIComponent(number)}&key=${encodeURIComponent(code)}`);
  }

  return (
    <section aria-labelledby="resume-admission-heading" className="mb-5 rounded-2xl border border-primary/25 bg-white p-4 shadow-sm sm:mb-6 sm:p-5">
      <h2 id="resume-admission-heading" className="text-lg font-bold text-primary">Already started an application?</h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">Enter your saved details to continue editing.</p>
      <form onSubmit={continueApplication} className="mt-4 grid gap-3">
        <div>
          <label htmlFor="resume-application-number" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">Temporary admission number</label>
          <input id="resume-application-number" name="applicationNo" value={applicationNo} onChange={event => setApplicationNo(event.target.value.toUpperCase())} placeholder="TMP-2026-XXXXXXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} required maxLength={17} className="min-h-12 w-full rounded-lg border border-slate-300 px-3 text-base uppercase tracking-wide outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
        </div>
        <div>
          <label htmlFor="resume-access-code" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">Private access code</label>
          <input id="resume-access-code" name="accessCode" type="password" value={accessCode} onChange={event => setAccessCode(event.target.value)} placeholder="Enter your private code" autoComplete="off" spellCheck={false} required minLength={20} maxLength={100} className="min-h-12 w-full rounded-lg border border-slate-300 px-3 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
        </div>
        {error && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
        <button type="submit" disabled={busy} className="mt-1 flex min-h-12 w-full items-center justify-center rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 sm:w-auto sm:justify-self-start">
          {busy ? "Opening application…" : "Continue application"}
        </button>
      </form>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">Both details are required. Keep your private access code secure and do not share it.</p>
    </section>
  );
}
