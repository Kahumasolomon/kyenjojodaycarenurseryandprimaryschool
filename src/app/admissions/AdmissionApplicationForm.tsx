"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import PhotoCropper from "@/components/shared/PhotoCropper";
import LocationFields from "@/components/shared/LocationFields";

type Values = Record<string, string>;
type Field = { key: string; label: string; step: number; type?: string; required?: boolean };
const fields: Field[] = [
  {key:"firstName",label:"First name",step:1,required:true},{key:"middleName",label:"Middle name",step:1},{key:"lastName",label:"Last name",step:1,required:true},
  {key:"sex",label:"Sex",step:1,required:true},{key:"dateOfBirth",label:"Date of birth",step:1,type:"date",required:true},{key:"religion",label:"Religion",step:1},{key:"nationality",label:"Nationality",step:1},
  {key:"classLevel",label:"Class applying for",step:2,required:true},{key:"stream",label:"Stream (if known)",step:2},{key:"boardingStatus",label:"Boarding status",step:2},{key:"busRoute",label:"Bus route",step:2},{key:"house",label:"House / team",step:2},
  {key:"lc1Name",label:"LC1 chairperson",step:3},{key:"lc1Contact",label:"LC1 contact (10 digits)",step:3},
  {key:"fatherName",label:"Father / guardian name",step:4},{key:"fatherPhone",label:"Father / guardian phone (10 digits)",step:4},{key:"fatherOccupation",label:"Father / guardian occupation",step:4},
  {key:"motherName",label:"Mother / guardian name",step:4},{key:"motherPhone",label:"Mother / guardian phone (10 digits)",step:4},{key:"motherOccupation",label:"Mother / guardian occupation",step:4},
  {key:"emergencyName",label:"Emergency contact name",step:4},{key:"emergencyPhone",label:"Emergency contact phone (10 digits)",step:4},
  {key:"sickness",label:"Known sickness / chronic illness",step:5},{key:"medicalAlert",label:"Important medical alert",step:5},{key:"canGoHomeAlone",label:"Parent confirms learner may go home alone",step:5},{key:"allergies",label:"Allergies",step:5},{key:"specialNeeds",label:"Special learning / support needs",step:5},{key:"bloodGroup",label:"Blood group",step:5},
  {key:"previousSchool",label:"Previous school",step:6},{key:"lastClass",label:"Last class attended",step:6},{key:"reasonForTransfer",label:"Reason for transfer",step:6},
];
const blank: Values = { ...Object.fromEntries(fields.map((f) => [f.key, f.key === "nationality" ? "Ugandan" : f.key === "boardingStatus" ? "DAY" : ""])), country: "Uganda", region: "", district: "", county: "", subcounty: "", parish: "", village: "" };
const phoneValid = (value: string) => !value || /^\d{10}$/.test(value);

export default function AdmissionApplicationForm({ existing, applicationNo, accessCode }: { existing?: Values; applicationNo?: string; accessCode?: string }) {
  const router = useRouter();
  const [values,setValues] = useState<Values>({...blank,...existing});
  const [step,setStep] = useState(1);
  const [photo,setPhoto] = useState<File|null>(null);
  const [cropFile,setCropFile] = useState<File|null>(null);
  const [localPhotoUrl,setLocalPhotoUrl] = useState("");
  const [errors,setErrors] = useState<Record<string,string>>({});
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const steps = ["Learner","Class","Location","Guardians","Health & safety","Previous school"];
  const shown = useMemo(() => fields.filter(f=>f.step===step),[step]);
  const existingPhotoUrl = existing?.photoUrl && applicationNo && accessCode
    ? `/api/admissions/applications/photo?applicationNo=${encodeURIComponent(applicationNo)}&key=${encodeURIComponent(accessCode)}`
    : "";
  const displayedPhotoUrl = localPhotoUrl || existingPhotoUrl;

  function change(key:string,value:string){
    setValues(v=>({...v,[key]:value}));
    setErrors(current=>{const next={...current};delete next[key];return next;});
    setError("");
  }

  function validateStep(target:number): Record<string,string> {
    const next: Record<string,string> = {};
    if(target===1){
      if(!values.firstName.trim()) next.firstName="Enter the learner's first name.";
      if(!values.lastName.trim()) next.lastName="Enter the learner's last name.";
      if(!values.sex) next.sex="Select the learner's sex.";
      if(!values.dateOfBirth) next.dateOfBirth="Enter the learner's date of birth.";
      else {
        const dob=new Date(values.dateOfBirth+"T00:00:00.000Z");
        if(!Number.isFinite(dob.getTime())||dob.toISOString().slice(0,10)!==values.dateOfBirth||dob>new Date()) next.dateOfBirth="Enter a valid date that is not in the future.";
      }
      if(!photo&&!existingPhotoUrl) next.photo="Add the learner's passport photo.";
    }
    if(target===2&&!values.classLevel) next.classLevel="Select the class the learner is applying for.";
    if(target===3&&!phoneValid(values.lc1Contact)) next.lc1Contact="Enter 10 digits, or leave this field blank.";
    if(target===4){
      if(!((values.fatherName.trim()&&values.fatherPhone.trim())||(values.motherName.trim()&&values.motherPhone.trim()))) {
        next.fatherName="Enter at least one guardian's name and phone number.";
        next.fatherPhone="Enter the matching 10-digit phone number.";
      }
      if(Boolean(values.fatherName.trim())!==Boolean(values.fatherPhone.trim())) {
        if(!values.fatherName.trim()) next.fatherName="Enter the guardian's name.";
        if(!values.fatherPhone.trim()) next.fatherPhone="Enter the guardian's phone number.";
      }
      if(Boolean(values.motherName.trim())!==Boolean(values.motherPhone.trim())) {
        if(!values.motherName.trim()) next.motherName="Enter the guardian's name.";
        if(!values.motherPhone.trim()) next.motherPhone="Enter the guardian's phone number.";
      }
      for(const key of ["fatherPhone","motherPhone","emergencyPhone"]){
        if(!phoneValid(values[key]||"")) next[key]="Enter exactly 10 digits, or leave this field blank.";
      }
      if(Boolean(values.emergencyName.trim())!==Boolean(values.emergencyPhone.trim())){
        if(!values.emergencyName.trim()) next.emergencyName="Enter the emergency contact's name.";
        if(!values.emergencyPhone.trim()) next.emergencyPhone="Enter the emergency contact's phone number.";
      }
    }
    return next;
  }

  function continueStep(){
    const next=validateStep(step);
    setErrors(next);
    if(Object.keys(next).length){
      const first=Object.keys(next)[0];
      if(first!=="photo") document.getElementById(`admission-${first}`)?.focus();
      return;
    }
    setError("");
    setStep(s=>Math.min(s+1,7));
  }

  async function submit(){
    const allErrors:Record<string,string>={};
    for(let index=1;index<=6;index++) Object.assign(allErrors,validateStep(index));
    if(Object.keys(allErrors).length){
      setErrors(allErrors);
      const first=Object.keys(allErrors)[0];
      const field=fields.find(item=>item.key===first);
      setStep(first==="photo"?1:(field?.step||1));
      setError("Please correct the highlighted fields before submitting.");
      if(first!=="photo") setTimeout(()=>document.getElementById(`admission-${first}`)?.focus(),0);
      return;
    }
    setError("");
    setBusy(true);
    try{
      const body=new FormData();
      body.set("data",JSON.stringify(values));
      if(photo) body.set("photo",photo);
      let response:Response;
      if(applicationNo&&accessCode){body.set("applicationNo",applicationNo);body.set("accessCode",accessCode);response=await fetch("/api/admissions/applications",{method:"PATCH",body});}
      else response=await fetch("/api/admissions/applications",{method:"POST",body});
      const payload=await response.json();
      if(!response.ok) throw new Error(payload.error||"Could not save the application.");
      if(applicationNo&&accessCode) router.push(`/admissions/application/${applicationNo}?key=${encodeURIComponent(accessCode)}`);
      else router.push(`/admissions/application/${payload.applicationNo}?key=${encodeURIComponent(payload.accessCode)}`);
    }catch(e){setError(e instanceof Error?e.message:"Could not save the application.");}
    finally{setBusy(false);}
  }

  function fieldError(key:string){return errors[key];}
  return <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="border-b bg-slate-50 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Online admission</p><h2 className="mt-1 text-xl font-bold text-slate-900">{applicationNo?"Update application":"Start an application"}</h2></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">{step===7?"Review":`Step ${step} of 6`}</span></div>
      <div className="mt-4 grid grid-cols-6 gap-1.5 sm:gap-2">{steps.map((label,i)=><div key={label}><div className={step>=i+1?"h-1.5 rounded-full bg-primary":"h-1.5 rounded-full bg-slate-200"}/><p className="mt-1 text-[10px] text-slate-500 sm:text-xs">{label}</p></div>)}</div>
    </div>
    <div className="p-4 sm:p-6">
      {step===1&&<div className="mb-5">
        <label htmlFor="admission-photo" className="mb-2 block text-sm font-semibold">Learner passport photo *</label>
        <input id="admission-photo" type="file" accept="image/*" capture="environment" aria-invalid={Boolean(errors.photo)} aria-describedby={errors.photo?"admission-photo-error":undefined} onChange={e=>{const file=e.target.files?.[0];if(file){setCropFile(file);setErrors(current=>{const next={...current};delete next.photo;return next;});}}} className={`block w-full rounded-lg border p-2 text-sm ${errors.photo?"border-red-500 bg-red-50":""}`}/>
        {cropFile&&<PhotoCropper file={cropFile} maxBytes={200*1024} maxDimension={1200} aspectRatio={3/4} label="learner photo" onCancel={()=>setCropFile(null)} onPrepared={file=>{setPhoto(file);setLocalPhotoUrl(URL.createObjectURL(file));setCropFile(null);setErrors(current=>{const next={...current};delete next.photo;return next;});}}/>}
        {displayedPhotoUrl&&<img src={displayedPhotoUrl} alt="Learner photo preview" className="mt-3 h-28 w-24 rounded-lg border object-cover"/>}
        {errors.photo&&<p id="admission-photo-error" role="alert" className="mt-1 text-xs font-medium text-red-700">{errors.photo}</p>}
        <p className="mt-1 text-xs text-slate-500">Use a clear portrait photo against a plain, light background. The school will reuse this photo if admission is approved.</p>
      </div>}
      {step===3&&<div className="mb-5"><LocationFields idPrefix="admission-location" value={{country:values.country,region:values.region,district:values.district,county:values.county,subcounty:values.subcounty,parish:values.parish,village:values.village}} onChange={location=>setValues(current=>({...current,...location}))}/></div>}
      {step<=6&&<div className="grid gap-4 sm:grid-cols-2">{shown.map(field=>{
        const message=fieldError(field.key);
        const common=`w-full rounded-lg border p-3 outline-none focus:ring-2 focus:ring-primary/30 ${message?"border-red-500 bg-red-50":"border-slate-300"}`;
        return <div key={field.key}>
          <label htmlFor={`admission-${field.key}`} className="mb-1 block text-sm font-medium text-slate-700">{field.label}{field.required?" *":""}</label>
          {field.key==="sex"?<select id={`admission-${field.key}`} required value={values[field.key]} aria-invalid={Boolean(message)} aria-describedby={message?`error-${field.key}`:undefined} onChange={e=>change(field.key,e.target.value)} className={common}><option value="">Select</option><option>Male</option><option>Female</option></select>
          :field.key==="classLevel"?<select id={`admission-${field.key}`} required value={values[field.key]} aria-invalid={Boolean(message)} aria-describedby={message?`error-${field.key}`:undefined} onChange={e=>change(field.key,e.target.value)} className={common}><option value="">Select class</option>{["Daycare","Baby Class","Middle Class","Top Class","P1","P2","P3","P4","P5","P6","P7"].map(value=><option key={value}>{value}</option>)}</select>
          :field.key==="boardingStatus"?<select id={`admission-${field.key}`} value={values[field.key]} onChange={e=>change(field.key,e.target.value)} className={common}><option value="DAY">Day scholar</option><option value="BOARDER">Boarder</option></select>
          :field.key==="canGoHomeAlone"?<select id={`admission-${field.key}`} value={values[field.key]} onChange={e=>change(field.key,e.target.value)} className={common}><option value="">Select</option><option value="true">Yes</option><option value="false">No</option></select>
          :<input id={`admission-${field.key}`} required={field.required} type={field.type||"text"} value={values[field.key]} aria-invalid={Boolean(message)} aria-describedby={message?`error-${field.key}`:undefined} onChange={e=>change(field.key,e.target.value)} className={common}/>}
          {message&&<p id={`error-${field.key}`} role="alert" className="mt-1 text-xs font-medium text-red-700">{message}</p>}
        </div>;
      })}</div>}
      {step===7&&<section aria-labelledby="admission-review-heading" className="space-y-4"><div><h3 id="admission-review-heading" className="text-lg font-bold text-slate-900">Review your application</h3><p className="mt-1 text-sm text-slate-600">Check the details below. Use Back to make corrections before submitting.</p></div><div className="rounded-xl border border-slate-200 p-4"><h4 className="font-semibold text-primary">Learner and placement</h4>{displayedPhotoUrl&&<img src={displayedPhotoUrl} alt="Learner passport photo" className="mt-3 h-24 w-20 rounded-lg border object-cover"/>}<dl className="mt-3 grid gap-3 sm:grid-cols-2">{fields.filter(item=>item.step<=2).map(item=><div key={item.key}><dt className="text-xs text-slate-500">{item.label}</dt><dd className="text-sm font-medium text-slate-900">{values[item.key]||"Not provided"}</dd></div>)}</dl></div><div className="rounded-xl border border-slate-200 p-4"><h4 className="font-semibold text-primary">Location and contacts</h4><dl className="mt-3 grid gap-3 sm:grid-cols-2">{([...([["Village",values.village],["Parish",values.parish],["Subcounty",values.subcounty],["County",values.county],["District",values.district],["Region",values.region],["Country",values.country]] as Array<[string,string]>),...fields.filter(item=>item.step===3||item.step===4).map(item=>[item.label,values[item.key]] as [string,string])]).map(([label,value])=><div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="text-sm font-medium text-slate-900">{value||"Not provided"}</dd></div>)}</dl></div><div className="rounded-xl border border-slate-200 p-4"><h4 className="font-semibold text-primary">Health and previous school</h4><dl className="mt-3 grid gap-3 sm:grid-cols-2">{fields.filter(item=>item.step>=5).map(item=><div key={item.key}><dt className="text-xs text-slate-500">{item.label}</dt><dd className="text-sm font-medium text-slate-900">{values[item.key]||"Not provided"}</dd></div>)}</dl></div><p className="text-xs text-slate-500">Please ensure the information is accurate. Submitting sends the application for school-office verification; it does not confirm admission.</p></section>}
      {error&&<p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}
      <div className="mt-6 flex items-center justify-between gap-3 border-t pt-4"><button type="button" disabled={step===1||busy} onClick={()=>{setStep(s=>s-1);setError("");}} className="rounded-lg border px-4 py-3 text-sm font-semibold disabled:opacity-40">Back</button>{step<7?<button type="button" onClick={step===6?()=>{setStep(7);setError("");}:continueStep} className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white">Continue</button>:<button type="button" disabled={busy} onClick={()=>void submit()} className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy?"Saving…":applicationNo?"Save changes":"Submit application"}</button>}</div>
      <p className="mt-4 text-xs leading-relaxed text-slate-500">Your application is not an admission or a school ID. It will remain pending for five days while you visit the school office for verification. Unconfirmed applications expire automatically.</p>
    </div>
  </div>;
}
