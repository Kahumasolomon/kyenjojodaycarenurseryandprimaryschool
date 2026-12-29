"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import PhotoCropper from "@/components/shared/PhotoCropper";

type Values = Record<string, string>;
const fields: { key: string; label: string; step: number; type?: string; required?: boolean }[] = [
  {key:"firstName",label:"First name",step:1,required:true},{key:"middleName",label:"Middle name",step:1},{key:"lastName",label:"Last name",step:1,required:true},
  {key:"sex",label:"Sex",step:1,required:true},{key:"dateOfBirth",label:"Date of birth",step:1,type:"date",required:true},{key:"religion",label:"Religion",step:1},{key:"nationality",label:"Nationality",step:1},
  {key:"classLevel",label:"Class applying for",step:2,required:true},{key:"stream",label:"Stream (if known)",step:2},{key:"boardingStatus",label:"Boarding status",step:2},{key:"busRoute",label:"Bus route",step:2},{key:"house",label:"House / team",step:2},
  {key:"country",label:"Country",step:3},{key:"district",label:"District",step:3},{key:"subcounty",label:"Subcounty / town council",step:3},{key:"parish",label:"Parish",step:3},{key:"village",label:"Village",step:3},{key:"lc1Name",label:"LC1 chairperson",step:3},{key:"lc1Contact",label:"LC1 contact",step:3},
  {key:"fatherName",label:"Father / guardian name",step:4},{key:"fatherPhone",label:"Father / guardian phone (10 digits)",step:4},{key:"fatherOccupation",label:"Father / guardian occupation",step:4},
  {key:"motherName",label:"Mother / guardian name",step:4},{key:"motherPhone",label:"Mother / guardian phone (10 digits)",step:4},{key:"motherOccupation",label:"Mother / guardian occupation",step:4},
  {key:"emergencyName",label:"Emergency contact name",step:4},{key:"emergencyPhone",label:"Emergency contact phone",step:4},
  {key:"sickness",label:"Known sickness / chronic illness",step:4},{key:"medicalAlert",label:"Important medical alert",step:4},{key:"canGoHomeAlone",label:"Parent confirms learner may go home alone",step:4},{key:"allergies",label:"Allergies",step:4},{key:"specialNeeds",label:"Special learning / support needs",step:4},{key:"bloodGroup",label:"Blood group",step:4},
  {key:"previousSchool",label:"Previous school",step:4},{key:"lastClass",label:"Last class attended",step:4},{key:"reasonForTransfer",label:"Reason for transfer",step:4},
];
const blank: Values = Object.fromEntries(fields.map((f) => [f.key, f.key === "country" ? "Uganda" : f.key === "nationality" ? "Ugandan" : f.key === "boardingStatus" ? "DAY" : ""]));

export default function AdmissionApplicationForm({ existing, applicationNo, accessCode }: { existing?: Values; applicationNo?: string; accessCode?: string }) {
  const router = useRouter();
  const [values,setValues] = useState<Values>({...blank,...existing});
  const [step,setStep] = useState(1);
  const [photo,setPhoto] = useState<File|null>(null);
  const [cropFile,setCropFile] = useState<File|null>(null);
  const [photoUrl,setPhotoUrl] = useState(existing?.photoUrl || "");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [result,setResult] = useState("");
  const steps = ["Learner","Class","Location","Guardians & health"];
  const shown = useMemo(() => fields.filter(f=>f.step===step),[step]);
  function change(key:string,value:string){setValues(v=>({...v,[key]:value}));}
  async function submit(){
    setError("");
    if(!photo && !photoUrl){setError("Please add the learner's passport photo before continuing.");setStep(1);return;}
    setBusy(true);
    try{
      const body=new FormData();
      body.set("data",JSON.stringify(values));
      if(photo) body.set("photo",photo);
      let response:Response;
      if(applicationNo && accessCode){body.set("applicationNo",applicationNo);body.set("accessCode",accessCode);response=await fetch("/api/admissions/applications",{method:"PATCH",body});}
      else response=await fetch("/api/admissions/applications",{method:"POST",body});
      const payload=await response.json();
      if(!response.ok) throw new Error(payload.error || "Could not save the application.");
      if(applicationNo && accessCode){setResult("Your application has been updated. The previous printed copy is now outdated.");router.refresh();}
      else router.push(`/admissions/application/${payload.applicationNo}?key=${encodeURIComponent(payload.accessCode)}`);
    }catch(e){setError(e instanceof Error?e.message:"Could not save the application.");}
    finally{setBusy(false);}
  }
  return <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="border-b bg-slate-50 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Online admission</p><h2 className="mt-1 text-xl font-bold text-slate-900">{applicationNo?"Update application":"Start an application"}</h2></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">Step {step} of 4</span></div>
      <div className="mt-4 grid grid-cols-4 gap-2">{steps.map((label,i)=><div key={label}><div className={step>=i+1?"h-1.5 rounded-full bg-primary":"h-1.5 rounded-full bg-slate-200"}/><p className="mt-1 text-[10px] text-slate-500 sm:text-xs">{label}</p></div>)}</div>
    </div>
    <div className="p-4 sm:p-6">
      {step===1&&<div className="mb-5"><label className="mb-2 block text-sm font-semibold">Learner passport photo *</label><input type="file" accept="image/*" capture="environment" onChange={e=>{const f=e.target.files?.[0];if(f)setCropFile(f);}} className="block w-full rounded-lg border p-2 text-sm"/>{cropFile&&<PhotoCropper file={cropFile} maxBytes={200*1024} maxDimension={1200} aspectRatio={3/4} label="learner photo" onCancel={()=>setCropFile(null)} onPrepared={f=>{setPhoto(f);setPhotoUrl(URL.createObjectURL(f));setCropFile(null);}}/>}{photoUrl&&<img src={photoUrl} alt="Learner photo preview" className="mt-3 h-28 w-24 rounded-lg border object-cover"/>}<p className="mt-1 text-xs text-slate-500">Use a clear portrait photo against a plain, light background. The school will reuse this photo if admission is approved.</p></div>}
      <div className="grid gap-4 sm:grid-cols-2">{shown.map(f=><div key={f.key}><label className="mb-1 block text-sm font-medium text-slate-700">{f.label}{f.required?" *":""}</label>{f.key==="sex"?<select required={f.required} value={values[f.key]} onChange={e=>change(f.key,e.target.value)} className="w-full rounded-lg border border-slate-300 p-3"><option value="">Select</option><option>Male</option><option>Female</option></select>:f.key==="classLevel"?<select required value={values[f.key]} onChange={e=>change(f.key,e.target.value)} className="w-full rounded-lg border border-slate-300 p-3"><option value="">Select class</option>{["Daycare","Baby Class","Middle Class","Top Class","P1","P2","P3","P4","P5","P6","P7"].map(v=><option key={v}>{v}</option>)}</select>:f.key==="boardingStatus"?<select value={values[f.key]} onChange={e=>change(f.key,e.target.value)} className="w-full rounded-lg border border-slate-300 p-3"><option value="DAY">Day scholar</option><option value="BOARDER">Boarder</option></select>:f.key==="canGoHomeAlone"?<select value={values[f.key]} onChange={e=>change(f.key,e.target.value)} className="w-full rounded-lg border border-slate-300 p-3"><option value="">Select</option><option value="true">Yes</option><option value="false">No</option></select>:<input required={f.required} type={f.type||"text"} value={values[f.key]} onChange={e=>change(f.key,e.target.value)} className="w-full rounded-lg border border-slate-300 p-3" />}</div>)}</div>
      {error&&<p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {result&&<p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{result}</p>}
      <div className="mt-6 flex items-center justify-between gap-3 border-t pt-4"><button type="button" disabled={step===1||busy} onClick={()=>setStep(s=>s-1)} className="rounded-lg border px-4 py-3 text-sm font-semibold disabled:opacity-40">Back</button>{step<4?<button type="button" onClick={()=>setStep(s=>s+1)} className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white">Continue</button>:<button type="button" disabled={busy} onClick={()=>void submit()} className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"Saving…":applicationNo?"Save changes":"Submit application"}</button>}</div>
      <p className="mt-4 text-xs leading-relaxed text-slate-500">Your application is not an admission or a school ID. It will remain pending for five days while you visit the school office for verification. Unconfirmed applications expire automatically.</p>
    </div>
  </div>;
}
