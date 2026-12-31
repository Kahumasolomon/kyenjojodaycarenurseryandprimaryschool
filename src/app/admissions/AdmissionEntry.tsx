"use client";

import { useState } from "react";
import AdmissionApplicationForm from "./AdmissionApplicationForm";
import ResumeAdmissionApplication from "./ResumeAdmissionApplication";

type Values = Record<string, string>;

export default function AdmissionEntry({ existing, applicationNo, accessCode, invalid = false }: { existing?: Values; applicationNo?: string; accessCode?: string; invalid?: boolean }) {
  const [choice, setChoice] = useState<"start" | "resume" | null>(applicationNo ? "start" : invalid ? "resume" : null);
  if (applicationNo && !invalid) return <AdmissionApplicationForm key={applicationNo} existing={existing} applicationNo={applicationNo} accessCode={accessCode} />;
  return <section aria-label="Choose an admission application action" className="space-y-4">
    {invalid && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">We could not verify this application, or it has expired or is no longer pending. Check both details or contact the school office for assistance.</div>}
    {!choice && <div className="grid gap-3 sm:grid-cols-2">
      <button type="button" onClick={() => setChoice("start")} className="rounded-2xl border-2 border-primary/30 bg-white p-5 text-left shadow-sm transition hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span className="text-xs font-bold uppercase tracking-wide text-primary">New application</span><span className="mt-2 block text-lg font-bold text-slate-900">Start an application</span><span className="mt-1 block text-sm text-slate-600">Begin a new learner application, one short section at a time.</span></button>
      <button type="button" onClick={() => setChoice("resume")} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-primary hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span className="text-xs font-bold uppercase tracking-wide text-slate-500">Returning parent</span><span className="mt-2 block text-lg font-bold text-slate-900">Continue an application</span><span className="mt-1 block text-sm text-slate-600">Open an application using its temporary number and private access code.</span></button>
    </div>}
    {choice === "start" && <div><button type="button" onClick={() => setChoice(null)} className="mb-3 text-sm font-semibold text-primary underline">← Back to choices</button><AdmissionApplicationForm /></div>}
    {choice === "resume" && <div><button type="button" onClick={() => setChoice(null)} className="mb-3 text-sm font-semibold text-primary underline">← Back to choices</button><ResumeAdmissionApplication /></div>}
  </section>;
}
