"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import type { LearnerState } from "@/app/admin/learners/actions";
import PhotoCropper from "@/components/shared/PhotoCropper";

export default function LearnerForm({ 
  action, 
  initialData, 
  isEdit = false 
}: { 
  action: (prev: LearnerState, fd: FormData) => Promise<LearnerState>;
  initialData?: any;
  isEdit?: boolean;
}) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const [step, setStep] = useState(1);
  const [showConfirm, setShowConfirm] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [preparedPhoto, setPreparedPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string>(initialData?.photoUrl || "");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoProgress, setPhotoProgress] = useState(0);
  const [photoStatus, setPhotoStatus] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [photoUploading, setPhotoUploading] = useState(false);
  const [stepError, setStepError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/learners");
      router.refresh();
    }
  }, [state?.success, router]);

  const nextStep = () => {
    const section = formRef.current?.querySelector<HTMLElement>(`[data-form-step="${step}"]`);
    const invalid = section?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(":invalid");
    if (invalid?.length) {
      setStepError("Please complete the highlighted required fields before continuing.");
      invalid[0].focus();
      invalid[0].reportValidity();
      return;
    }
    setStepError("");
    setStep((current) => Math.min(current + 1, 4));
  };

  async function uploadLearnerPhoto(file: File) {
    setPreparedPhoto(file);
    setPhotoUploading(true);
    setPhotoError("");
    setPhotoStatus("Uploading cropped photo");
    setPhotoProgress(0);
    try {
      setPhotoProgress(10);
      const response = await fetch("/api/learners/photo/upload", {
        method: "POST",
        headers: { "Content-Type": "image/jpeg" },
        body: file,
      });
      const payload = await response.json();
      if (!response.ok || typeof payload.url !== "string") {
        throw new Error(payload.error || "Photo upload failed. Please try again.");
      }
      setPhotoProgress(100);
      setPhotoUrl(payload.url);
      setPhotoStatus("Photo uploaded — save the learner form to apply it");
      setPreparedPhoto(null);
    } catch (error) {
      setPhotoStatus("Upload failed");
      setPhotoError(error instanceof Error ? error.message : "Photo upload failed. Try again.");
    } finally {
      setPhotoUploading(false);
    }
  }
  const prevStep = () => setStep((s) => Math.max(s - 1, 1));

  const dob = initialData?.dateOfBirth ? new Date(initialData.dateOfBirth).toISOString().split('T')[0] : "";
  const admDate = initialData?.admissionDate ? new Date(initialData.admissionDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
      e.preventDefault();
    }
  };

  const handleSubmitClick = () => {
    if (photoUploading) {
      setPhotoError("Please wait for the learner photo upload to finish before saving.");
      return;
    }
    if (!validateAllSteps()) return;
    if (isEdit) {
      setShowConfirm(true);
    } else {
      formRef.current?.requestSubmit();
    }
  };

  const validateAllSteps = () => {
    for (let current = 1; current <= 4; current += 1) {
      const section = formRef.current?.querySelector<HTMLElement>(`[data-form-step="${current}"]`);
      const invalid = section?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(":invalid");
      if (invalid?.length) {
        setStep(current);
        setStepError("Please complete the highlighted required fields before saving.");
        window.setTimeout(() => {
          invalid[0].focus();
          invalid[0].reportValidity();
        }, 0);
        return false;
      }
    }
    setStepError("");
    return true;
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (photoUploading) {
      e.preventDefault();
      setPhotoError("Please wait for the learner photo upload to finish before saving.");
      return;
    }
    if (step < 4) {
      e.preventDefault();
    }
  };

  return (
    <>
      <form 
        noValidate
        ref={formRef}
        action={formAction} 
        onSubmit={handleFormSubmit}
        onKeyDown={handleKeyDown} 
        className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
      >
        {initialData?.id && <input type="hidden" name="id" value={initialData.id} />}
        {initialData?.photoUrl && <input type="hidden" name="existingPhoto" value={initialData.photoUrl} />}
        <input type="hidden" name="photoUrl" value={photoUrl} />

        <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex justify-between items-center text-xs font-semibold text-gray-500">
          <span aria-current={step === 1 ? "step" : undefined} className={step >= 1 ? "text-primary" : ""}>1. Bio</span>
          <span aria-current={step === 2 ? "step" : undefined} className={step >= 2 ? "text-primary" : ""}>2. Class</span>
          <span aria-current={step === 3 ? "step" : undefined} className={step >= 3 ? "text-primary" : ""}>3. Location</span>
          <span aria-current={step === 4 ? "step" : undefined} className={step >= 4 ? "text-primary" : ""}>4. Health &amp; Parents</span>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          
          {/* STEP 1: BIO */}
          <div data-form-step="1" className={step === 1 ? "block" : "hidden"}>
            <h2 className="text-lg font-bold text-primary mb-4">Learner Bio & Photo</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1">Learner Photo (Optional)</label>
                <input type="file" accept="image/*" capture="environment" onChange={(event) => { const file = event.target.files?.[0]; if (file) { setPreparedPhoto(null); setCropFile(file); } }} className="w-full text-sm border p-2 rounded" />
                {cropFile && <PhotoCropper file={cropFile} maxBytes={200 * 1024} maxDimension={1200} aspectRatio={3 / 4} label="learner photo" onCancel={() => setCropFile(null)} onPrepared={(file) => { setCropFile(null); setPhotoPreview(URL.createObjectURL(file)); void uploadLearnerPhoto(file); }} />}
                {photoPreview && <img src={photoPreview} alt="Prepared learner photo preview" className="mt-2 h-24 w-20 rounded-lg border object-cover" />}
                {photoUrl && <p className="mt-1 text-xs font-semibold text-green-700">{initialData?.photoUrl === photoUrl ? "Current photo exists." : "New photo ready."}</p>}
                {photoStatus && <div className="mt-2" role="status"><div className="flex justify-between text-xs text-slate-600"><span>{photoStatus}</span><span>{photoProgress}%</span></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-indigo-600" style={{ width: photoProgress + "%" }} /></div></div>}
                {preparedPhoto && photoError && <button type="button" onClick={() => void uploadLearnerPhoto(preparedPhoto)} className="mt-2 rounded-lg border px-3 py-2 text-xs font-semibold">Retry photo upload</button>}
                {photoError && <p role="alert" className="mt-1 text-xs text-rose-700">{photoError}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Admission Number *</label>
                <input name="admissionNo" defaultValue={initialData?.admissionNo} required className="w-full rounded border p-2.5 text-sm invalid:border-red-500 invalid:bg-red-50" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Admission Date</label>
                <input type="date" name="admissionDate" defaultValue={admDate} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <select name="status" defaultValue={initialData?.status || "ACTIVE"} className="w-full rounded border p-2.5 text-sm invalid:border-red-500 invalid:bg-red-50">
                  <option value="ACTIVE">Active</option>
                  <option value="GRADUATED">Graduated</option>
                  <option value="TRANSFERRED">Transferred</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">First Name *</label>
                <input name="firstName" defaultValue={initialData?.firstName} required className="w-full rounded border p-2.5 text-sm invalid:border-red-500 invalid:bg-red-50" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Middle Name</label>
                <input name="middleName" defaultValue={initialData?.middleName} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Last Name *</label>
                <input name="lastName" defaultValue={initialData?.lastName} required className="w-full rounded border p-2.5 text-sm invalid:border-red-500 invalid:bg-red-50" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Sex</label>
                <select name="sex" defaultValue={initialData?.sex} className="w-full rounded border p-2.5 text-sm">
                  <option value="">Select...</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Date of Birth</label>
                <input type="date" name="dateOfBirth" defaultValue={dob} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Religion</label>
                <input name="religion" defaultValue={initialData?.religion} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Nationality</label>
                <input name="nationality" defaultValue={initialData?.nationality || "Ugandan"} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium mb-1 text-red-600">Medical Alert / Allergies</label>
                <input name="medicalAlert" defaultValue={initialData?.medicalAlert} placeholder="e.g. Severe Asthma - Carries Inhaler" className="w-full rounded border p-2.5 text-sm border-red-200 bg-red-50" />
              </div>
            </div>
          </div>

          {/* STEP 2: CLASS & TRANSPORT */}
          <div data-form-step="2" className={step === 2 ? "block" : "hidden"}>
            <h2 className="text-lg font-bold text-primary mb-4">Class & Transport</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1">Class Level *</label>
                <select name="classLevel" defaultValue={initialData?.classLevel} required className="w-full rounded border p-2.5 text-sm invalid:border-red-500 invalid:bg-red-50">
                  <option value="">Select Class...</option>
                  <option value="Daycare">Daycare</option>
                  <option value="Baby Class">Baby Class</option>
                  <option value="Middle Class">Middle Class</option>
                  <option value="Top Class">Top Class</option>
                  <option value="P1">P1</option>
                  <option value="P2">P2</option>
                  <option value="P3">P3</option>
                  <option value="P4">P4</option>
                  <option value="P5">P5</option>
                  <option value="P6">P6</option>
                  <option value="P7">P7</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Stream</label>
                <input name="stream" defaultValue={initialData?.stream} placeholder="e.g. East" className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Boarding Status</label>
                <select name="boardingStatus" defaultValue={initialData?.boardingStatus || "DAY"} className="w-full rounded border p-2.5 text-sm">
                  <option value="DAY">Day Scholar</option>
                  <option value="BOARDER">Boarder</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Bus Route</label>
                <input name="busRoute" defaultValue={initialData?.busRoute} placeholder="e.g. Route A" className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">House / Team</label>
                <input name="house" defaultValue={initialData?.house} placeholder="e.g. Lions, Eagles" className="w-full rounded border p-2.5 text-sm" />
              </div>
            </div>
          </div>

          {/* STEP 3: LOCATION */}
          <div data-form-step="3" className={step === 3 ? "block" : "hidden"}>
            <h2 className="text-lg font-bold text-primary mb-4">Location & Origin</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1">Country</label>
                <input name="country" defaultValue={initialData?.country || "Uganda"} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">District</label>
                <input name="district" defaultValue={initialData?.district} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Subcounty / Town Council</label>
                <input name="subcounty" defaultValue={initialData?.subcounty} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Parish</label>
                <input name="parish" defaultValue={initialData?.parish} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Village</label>
                <input name="village" defaultValue={initialData?.village} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">LC1 Chairperson Name</label>
                <input name="lc1Name" defaultValue={initialData?.lc1Name} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">LC1 Contact</label>
                <input name="lc1Contact" defaultValue={initialData?.lc1Contact} className="w-full rounded border p-2.5 text-sm" />
              </div>
            </div>
          </div>

          {/* STEP 4: HEALTH & PARENTS */}
          <div data-form-step="4" className={step === 4 ? "block" : "hidden"}>
            <h2 className="text-lg font-bold text-primary mb-4">Health & Parents</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1">Known Sickness / Chronic Illness</label>
                <input name="sickness" defaultValue={initialData?.sickness} placeholder="e.g. Asthma" className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Blood Group</label>
                <input name="bloodGroup" defaultValue={initialData?.bloodGroup} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Emergency Contact Name</label>
                <input name="emergencyName" defaultValue={initialData?.emergencyName} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Emergency Contact Phone</label>
                <input name="emergencyPhone" defaultValue={initialData?.emergencyPhone} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Father's Full Name</label>
                <input name="fatherName" defaultValue={initialData?.fatherName} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Father's Phone</label>
                <input name="fatherPhone" defaultValue={initialData?.fatherPhone} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mother's Full Name</label>
                <input name="motherName" defaultValue={initialData?.motherName} className="w-full rounded border p-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mother's Phone</label>
                <input name="motherPhone" defaultValue={initialData?.motherPhone} className="w-full rounded border p-2.5 text-sm" />
              </div>
            </div>
          </div>

        </div>

        {stepError && <p role="alert" className="mx-4 mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700 sm:mx-6">{stepError}</p>}\n        <div className="bg-gray-50 px-4 py-4 border-t border-gray-200 flex items-center justify-between">
          <div>
            {step > 1 && (
              <button type="button" onClick={prevStep} className="rounded bg-white border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100">
                &larr; Back
              </button>
            )}
          </div>
          
          <div>
            {step < 4 ? (
              <button type="button" onClick={nextStep} className="rounded bg-primary px-6 py-2 text-sm font-semibold text-white hover:bg-primary-dark shadow-sm">
                Next Step &rarr;
              </button>
            ) : (
              <button type="button" onClick={handleSubmitClick} className="rounded bg-accent px-6 py-2 text-sm font-semibold text-white hover:bg-accent-dark shadow-md">
                {photoUploading ? "Uploading photo…" : isEdit ? "Save Changes" : "Save Learner"}
              </button>
            )}
          </div>
        </div>

        {state?.error && <p className="text-sm text-red-600 font-bold bg-red-50 p-3 text-center border-t border-red-200">{state.error}</p>}
      </form>

      {showConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm transition-opacity">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-6 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Save Changes?</h3>
              <p className="text-sm text-gray-500 mb-6">Are you sure you want to update this learner's details? This will overwrite the current record.</p>
              
              <div className="flex gap-3 justify-center w-full">
                <button onClick={() => setShowConfirm(false)} className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition">
                  Cancel
                </button>
                <button onClick={() => { setShowConfirm(false); formRef.current?.requestSubmit(); }} className="flex-1 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark transition">
                  Yes, Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}