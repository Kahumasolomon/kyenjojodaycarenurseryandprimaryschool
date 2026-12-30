"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { restoreRejectedAdmissionApplication, permanentlyDeleteRejectedAdmissionApplication } from "./admission-actions";

type Item={id:string;applicationNo:string;submittedAt:string;rejectedAt:string|null;rejectionReason:string|null;data:Record<string,string>};
export default function RejectedApplications({items}:{items:Item[]}) {
 const router=useRouter(); const [busy,start]=useTransition(); const [notice,setNotice]=useState(""); const [error,setError]=useState(""); const [pendingDelete,setPendingDelete]=useState<Item|null>(null);
 async function run(id:string,kind:"restore"|"delete") {
  setError("");setNotice("");
  start(()=>{const task=kind==="restore"?restoreRejectedAdmissionApplication(id):permanentlyDeleteRejectedAdmissionApplication(id);
   void task.then(r=>{setNotice(kind==="restore"?`Application ${r.applicationNo} restored to pending review. It has a new five-day review period.`:`Application ${r.applicationNo} and its stored photo were permanently deleted.`);setPendingDelete(null);router.refresh();})
   .catch(e=>setError(e instanceof Error?e.message:"The action could not be completed."));});
 }
 return <div className="space-y-4">
  <div><h2 className="text-xl font-bold text-primary">Rejected Applications</h2><p className="text-sm text-slate-500">{items.length} rejected application(s) available for review, restoration or permanent deletion.</p></div>
  {notice&&<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
  {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
  {!items.length?<div className="rounded-xl border border-dashed p-10 text-center text-sm text-slate-500">There are no rejected applications in the archive.</div>:items.map(item=><article key={item.id} className="rounded-xl border bg-white p-4 shadow-sm">
   <div className="flex flex-wrap items-start justify-between gap-3"><div><span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-800">Rejected</span><h3 className="mt-2 text-lg font-bold">{item.data.firstName} {item.data.middleName} {item.data.lastName}</h3><p className="text-sm text-slate-600">{item.applicationNo} · {item.data.classLevel||"Class not specified"}</p></div><div className="text-sm text-slate-500">Rejected: {item.rejectedAt?new Date(item.rejectedAt).toLocaleString():"—"}</div></div>
   <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700"><b>Reason:</b> {item.rejectionReason||"No reason recorded."}</p>
   <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold text-primary">View saved application details</summary><div className="mt-2 grid gap-2 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-2">{Object.entries(item.data).filter(([,v])=>Boolean(v)).map(([k,v])=><p key={k}><b>{k.replace(/([A-Z])/g," $1")}: </b>{v}</p>)}</div></details>
   <div className="mt-4 flex flex-wrap gap-2"><Link href={`/admin/learners/applications/${item.id}`} className="rounded-lg border px-4 py-2 text-sm font-semibold">View saved form</Link><button disabled={busy} onClick={()=>run(item.id,"restore")} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Restore to pending</button><button disabled={busy} onClick={()=>setPendingDelete(item)} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">Delete permanently</button></div>
  </article>)}
  {pendingDelete&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setPendingDelete(null);}}>
   <section role="dialog" aria-modal="true" aria-labelledby="delete-rejected-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
    <div className="flex items-start gap-3"><div className="rounded-full bg-red-50 p-3 text-red-700" aria-hidden="true">!</div><div><h3 id="delete-rejected-title" className="text-lg font-bold text-slate-900">Permanently delete application?</h3><p className="mt-2 text-sm leading-6 text-slate-600">You are about to permanently delete the rejected application for <b>{pendingDelete.data.firstName} {pendingDelete.data.lastName}</b> ({pendingDelete.applicationNo}) and its stored learner photo. This action cannot be undone.</p></div></div>
    <div className="mt-6 flex flex-wrap justify-end gap-2"><button type="button" disabled={busy} onClick={()=>setPendingDelete(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">Cancel</button><button type="button" disabled={busy} onClick={()=>run(pendingDelete.id,"delete")} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy?"Deleting…":"Yes, delete permanently"}</button></div>
   </section>
  </div>}
 </div>;
}
