"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { approveAdmissionApplication, rejectAdmissionApplication } from "./admission-actions";

type Item = {id:string;applicationNo:string;submittedAt:string;expiresAt:string;photoUrl:string;data:Record<string,string>;pdfVersion:number};
type Dialog = {kind:"approve"|"reject";id:string}|null;

export default function PendingApplications({items}:{items:Item[]}) {
  const router=useRouter();
  const [query,setQuery]=useState("");
  const [busy,startTransition]=useTransition();
  const [message,setMessage]=useState<{kind:"success"|"error";text:string}|null>(null);
  const [dialog,setDialog]=useState<Dialog>(null);
  const [reason,setReason]=useState("");
  const filtered=useMemo(()=>items.filter(item=>{
    const d=item.data; const hay=[item.applicationNo,d.firstName,d.middleName,d.lastName,d.fatherName,d.motherName,d.fatherPhone,d.motherPhone].join(" ").toLowerCase();
    return hay.includes(query.toLowerCase());
  }),[items,query]);

  function openApprove(id:string){setMessage(null);setDialog({kind:"approve",id});}
  function openReject(id:string){setMessage(null);setReason("");setDialog({kind:"reject",id});}
  function submitDecision(){
    if(!dialog||busy)return;
    const selected=dialog;
    setMessage(null);
    startTransition(()=>{
      const action=selected.kind==="approve"
        ? approveAdmissionApplication(selected.id).then(result=>({kind:"success" as const,text:`Application approved. The learner record was created successfully. Official admission number: ${result.admissionNo}.`}))
        : rejectAdmissionApplication(selected.id,reason).then(()=>({kind:"success" as const,text:"Application rejected. The decision has been saved."}));
      void action.then(result=>{setMessage(result);setDialog(null);setReason("");router.refresh();})
        .catch(error=>setMessage({kind:"error",text:error instanceof Error?error.message:"The request could not be completed. Please try again."}));
    });
  }

  return <div className="space-y-4">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-bold text-primary">Pending Applications</h2><p className="text-sm text-slate-500">{items.length} waiting for school verification</p></div><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search applicant, learner or phone…" className="w-full rounded-lg border p-3 text-sm sm:max-w-sm"/></div>
    {message&&<div role="status" aria-live="polite" className={`flex items-start gap-3 rounded-xl border p-4 text-sm shadow-sm ${message.kind==="success"?"border-emerald-200 bg-emerald-50 text-emerald-900":"border-red-200 bg-red-50 text-red-900"}`}><span aria-hidden="true" className="text-lg font-bold">{message.kind==="success"?"✓":"!"}</span><p className="flex-1">{message.text}</p><button type="button" onClick={()=>setMessage(null)} aria-label="Dismiss notification" className="rounded-md px-2 font-semibold hover:bg-black/5">×</button></div>}
    {filtered.length===0?<div className="rounded-xl border border-dashed p-10 text-center text-sm text-slate-500">No pending applications match this search.</div>:filtered.map(item=><article key={item.id} className="overflow-hidden rounded-xl border bg-white shadow-sm">
      <div className="flex flex-col gap-4 p-4 sm:flex-row"><img src={`/api/admissions/applications/photo?applicationNo=${encodeURIComponent(item.applicationNo)}`} alt="Learner applicant" className="h-28 w-24 rounded-lg border bg-slate-50 object-cover" loading="lazy"/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Waiting for approval</p><h3 className="mt-1 text-lg font-bold">{item.data.firstName} {item.data.middleName} {item.data.lastName}</h3><p className="text-sm text-slate-600">{item.applicationNo} · {item.data.classLevel} · {item.data.sex}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">Temporary number</span></div>
        <div className="mt-3 grid gap-x-5 gap-y-1 text-sm sm:grid-cols-2"><p><b>Date of birth:</b> {item.data.dateOfBirth||"—"}</p><p><b>Father / guardian:</b> {item.data.fatherName||"—"} {item.data.fatherPhone||""}</p><p><b>Mother / guardian:</b> {item.data.motherName||"—"} {item.data.motherPhone||""}</p><p><b>Previous school:</b> {item.data.previousSchool||"—"}</p><p><b>Submitted:</b> {new Date(item.submittedAt).toLocaleString()}</p><p><b>Expires:</b> {new Date(item.expiresAt).toLocaleString()}</p></div>
        <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold text-primary">View full application details</summary><div className="mt-2 grid gap-2 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-2">{Object.entries(item.data).filter(([,v])=>Boolean(v)).map(([k,v])=><p key={k}><span className="font-semibold">{k.replace(/([A-Z])/g," $1")}: </span>{v}</p>)}</div></details>
        <div className="mt-4 flex flex-wrap gap-2"><Link href={`/admin/learners/applications/${item.id}`} className="rounded-lg border px-4 py-2 text-sm font-semibold">Open / Print form</Link><button disabled={busy} onClick={()=>openApprove(item.id)} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Approve & create learner</button><button disabled={busy} onClick={()=>openReject(item.id)} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">Reject</button></div>
      </div></div>
    </article>)}
    {dialog&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)setDialog(null);}}>
      <section role="dialog" aria-modal="true" aria-labelledby="admission-decision-title" aria-describedby="admission-decision-description" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-full text-xl font-bold ${dialog.kind==="approve"?"bg-emerald-100 text-emerald-700":"bg-red-100 text-red-700"}`} aria-hidden="true">{dialog.kind==="approve"?"✓":"!"}</div>
        <h3 id="admission-decision-title" className="text-lg font-bold text-slate-900">{dialog.kind==="approve"?"Approve this application?":"Reject this application?"}</h3>
        <p id="admission-decision-description" className="mt-2 text-sm leading-6 text-slate-600">{dialog.kind==="approve"?"This will create an official learner record and assign the next available school admission number. Please make sure the application details have been checked.":"The application will be marked as rejected and will no longer be available for approval. You can add a short reason below (optional)."}</p>
        {dialog.kind==="reject"&&<label className="mt-4 block text-sm font-semibold text-slate-700">Reason for rejection <span className="font-normal text-slate-500">(optional)</span><textarea value={reason} onChange={event=>setReason(event.target.value.slice(0,500))} rows={3} maxLength={500} placeholder="Write a brief explanation for the school record…" className="mt-2 w-full resize-y rounded-lg border border-slate-300 p-3 text-sm font-normal outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"/></label>}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" disabled={busy} onClick={()=>setDialog(null)} className="min-h-11 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button><button type="button" disabled={busy} onClick={submitDecision} className={`min-h-11 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${dialog.kind==="approve"?"bg-emerald-700 hover:bg-emerald-800":"bg-red-600 hover:bg-red-700"}`}>{busy?"Please wait…":dialog.kind==="approve"?"Yes, approve application":"Yes, reject application"}</button></div>
      </section>
    </div>}
  </div>;
}
