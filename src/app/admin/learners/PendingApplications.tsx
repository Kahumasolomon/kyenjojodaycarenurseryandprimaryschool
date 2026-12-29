"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { approveAdmissionApplication, rejectAdmissionApplication } from "./admission-actions";

type Item = {id:string;applicationNo:string;submittedAt:string;expiresAt:string;photoUrl:string;data:Record<string,string>;pdfVersion:number};
export default function PendingApplications({items}:{items:Item[]}) {
  const router=useRouter();
  const [query,setQuery]=useState("");
  const [busy,startTransition]=useTransition();
  const [message,setMessage]=useState("");
  const filtered=useMemo(()=>items.filter(item=>{
    const d=item.data; const hay=[item.applicationNo,d.firstName,d.middleName,d.lastName,d.fatherName,d.motherName,d.fatherPhone,d.motherPhone].join(" ").toLowerCase();
    return hay.includes(query.toLowerCase());
  }),[items,query]);
  function approve(id:string){
    if(!window.confirm("Approve this application and create an official learner record with the next available School Admission Number?"))return;
    setMessage("");
    startTransition(()=>{void approveAdmissionApplication(id).then(result=>{setMessage(`Approved successfully. Official School ID: ${result.admissionNo}`);router.refresh();}).catch(e=>setMessage(e instanceof Error?e.message:"Approval failed."));});
  }
  function reject(id:string){
    const reason=window.prompt("Optional reason for rejection:")||"";
    if(!window.confirm("Reject this pending application?"))return;
    setMessage("");
    startTransition(()=>{void rejectAdmissionApplication(id,reason).then(()=>{setMessage("Application rejected.");router.refresh();}).catch(e=>setMessage(e instanceof Error?e.message:"Could not reject application."));});
  }
  return <div className="space-y-4">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-bold text-primary">Pending Applications</h2><p className="text-sm text-slate-500">{items.length} waiting for school verification</p></div><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search applicant, learner or phone…" className="w-full rounded-lg border p-3 text-sm sm:max-w-sm"/></div>
    {message&&<p role="status" className="rounded-lg border bg-slate-50 p-3 text-sm">{message}</p>}
    {filtered.length===0?<div className="rounded-xl border border-dashed p-10 text-center text-sm text-slate-500">No pending applications match this search.</div>:filtered.map(item=><article key={item.id} className="overflow-hidden rounded-xl border bg-white shadow-sm">
      <div className="flex flex-col gap-4 p-4 sm:flex-row"><img src={`/api/admissions/applications/photo?applicationNo=${encodeURIComponent(item.applicationNo)}`} alt="Learner applicant" className="h-28 w-24 rounded-lg border bg-slate-50 object-cover" loading="lazy"/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Waiting for approval</p><h3 className="mt-1 text-lg font-bold">{item.data.firstName} {item.data.middleName} {item.data.lastName}</h3><p className="text-sm text-slate-600">{item.applicationNo} · {item.data.classLevel} · {item.data.sex}</p></div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">Temporary number</span></div>
        <div className="mt-3 grid gap-x-5 gap-y-1 text-sm sm:grid-cols-2"><p><b>Date of birth:</b> {item.data.dateOfBirth||"—"}</p><p><b>Father / guardian:</b> {item.data.fatherName||"—"} {item.data.fatherPhone||""}</p><p><b>Mother / guardian:</b> {item.data.motherName||"—"} {item.data.motherPhone||""}</p><p><b>Previous school:</b> {item.data.previousSchool||"—"}</p><p><b>Submitted:</b> {new Date(item.submittedAt).toLocaleString()}</p><p><b>Expires:</b> {new Date(item.expiresAt).toLocaleString()}</p></div>
        <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold text-primary">View full application details</summary><div className="mt-2 grid gap-2 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-2">{Object.entries(item.data).filter(([,v])=>Boolean(v)).map(([k,v])=><p key={k}><span className="font-semibold">{k.replace(/([A-Z])/g," $1")}: </span>{v}</p>)}</div></details>
        <div className="mt-4 flex flex-wrap gap-2"><Link href={`/admin/learners/applications/${item.id}`} className="rounded-lg border px-4 py-2 text-sm font-semibold">Open / Print form</Link><button disabled={busy} onClick={()=>approve(item.id)} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Approve & create learner</button><button disabled={busy} onClick={()=>reject(item.id)} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">Reject</button></div>
      </div></div>
    </article>)}
  </div>;
}
