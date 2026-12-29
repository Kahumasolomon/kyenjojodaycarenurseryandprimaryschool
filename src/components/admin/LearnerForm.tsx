"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import type { LearnerState } from "@/app/admin/learners/actions";
import SearchableSelect from "./SearchableSelect";

const MAX_LEARNER_PHOTO_BYTES = 200 * 1024;
const LEARNER_UPLOAD_TIMEOUT_MS = 150_000;
const MAX_LEARNER_UPLOAD_ATTEMPTS = 3;

type LearnerUploadProgress = { loaded: number; total: number; percentage: number };

function uploadLearnerPhoto(
  file: File,
  signal: AbortSignal,
  onProgress: (progress: LearnerUploadProgress) => void,
): Promise<{ url: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      signal.removeEventListener("abort", abortRequest);
      callback();
    };
    const abortRequest = () => xhr.abort();

    xhr.open("POST", "/api/learners/photo/upload");
    xhr.responseType = "json";
    xhr.timeout = LEARNER_UPLOAD_TIMEOUT_MS;
    xhr.withCredentials = true;
    xhr.setRequestHeader("Content-Type", "image/jpeg");
    xhr.upload.onprogress = (event) => {
      const total = event.lengthComputable ? event.total : file.size;
      onProgress({
        loaded: event.loaded,
        total,
        percentage: total > 0 ? Math.min(100, Math.round((event.loaded / total) * 100)) : 0,
      });
    };
    xhr.onload = () => {
      const response = xhr.response as { url?: string; error?: string } | null;
      if (xhr.status >= 200 && xhr.status < 300 && response?.url) {
        finish(() => resolve({ url: response.url as string }));
      } else {
        finish(() => reject(new Error(response?.error || "Learner photo upload failed (HTTP " + xhr.status + ").")));
      }
    };
    xhr.onerror = () => finish(() => reject(new Error("Network connection to the school server failed.")));
    xhr.ontimeout = () => finish(() => reject(new Error("The learner photo upload timed out.")));
    xhr.onabort = () => finish(() => reject(new DOMException("Upload cancelled.", "AbortError")));

    if (signal.aborted) {
      abortRequest();
      return;
    }
    signal.addEventListener("abort", abortRequest, { once: true });
    xhr.send(file);
  });
}

async function canvasToPassportFile(source: CanvasImageSource, sourceWidth: number, sourceHeight: number): Promise<File> {
  const sourceRatio = sourceWidth / sourceHeight;
  const targetRatio = 3 / 4;
  let cropWidth = sourceWidth;
  let cropHeight = sourceHeight;
  if (sourceRatio > targetRatio) {
    cropWidth = sourceHeight * targetRatio;
  } else {
    cropHeight = sourceWidth / targetRatio;
  }
  const cropX = (sourceWidth - cropWidth) / 2;
  const cropY = (sourceHeight - cropHeight) / 2;

  for (const size of [480, 400, 320]) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(size * 3 / 4);
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Photo processing is not available in this browser.");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(source, cropX, cropY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.84, 0.76, 0.68, 0.60, 0.52, 0.44]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= MAX_LEARNER_PHOTO_BYTES) {
        return new File([blob], "learner-passport.jpg", { type: "image/jpeg", lastModified: Date.now() });
      }
    }
  }
  throw new Error("Could not reduce this image below 200 KB. Please try another photo.");
}

async function preparePassportPhoto(file: File): Promise<File> {
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("Choose an image smaller than 12 MB so it can be processed safely.");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("This image could not be opened. Please choose another photo."));
    });
    return await canvasToPassportFile(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function LearnerForm({ 
  action, 
  initialData, 
  isEdit = false,
  streams = [],
}: { 
  action: (prev: LearnerState, fd: FormData) => Promise<LearnerState>;
  initialData?: any;
  isEdit?: boolean;
  streams?: { classLevel: string; name: string }[];
}) {
  const [state, formAction] = useFormState(action, { error: null, success: false });
  const [step, setStep] = useState(1);
  const [showConfirm, setShowConfirm] = useState(false);
  const [classLevel, setClassLevel] = useState(initialData?.classLevel || "");
  const [selectedStream, setSelectedStream] = useState(initialData?.stream || "");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [serverErrorDismissed, setServerErrorDismissed] = useState(false);
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const confirmedSubmitRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [photoUrl, setPhotoUrl] = useState<string>(initialData?.photoUrl || "");
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const [photoUploadProgress, setPhotoUploadProgress] = useState(0);
  const [photoUploadStage, setPhotoUploadStage] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  async function uploadPreparedPhoto(file: File) {
    setPhotoUploading(true);
    setPhotoUploadProgress(0);
    setPhotoUploadStage("Connecting to the school server");
    setPhotoUploadError(null);
    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return previewUrl;
    });

    try {
      let uploadedUrl: string | null = null;

      for (let attempt = 1; attempt <= MAX_LEARNER_UPLOAD_ATTEMPTS; attempt++) {
        const controller = new AbortController();
        try {
          const result = await uploadLearnerPhoto(file, controller.signal, (event) => {
            setPhotoUploadStage(event.loaded > 0 ? "Uploading learner photo" : "Connecting to the school server");
            setPhotoUploadProgress(event.percentage);
          });
          uploadedUrl = result.url;
          break;
        } catch (uploadError) {
          const message = uploadError instanceof Error ? uploadError.message : String(uploadError);
          const retryable = (uploadError instanceof Error && uploadError.name === "AbortError")
            || /network|fetch|connection|timed? ?out|timeout|socket|temporar|poor network|failed to upload|failed to fetch|load failed|\b(429|500|502|503|504)\b/i.test(message);

          if (attempt < MAX_LEARNER_UPLOAD_ATTEMPTS && retryable) {
            setPhotoUploadProgress(0);
            setPhotoUploadStage(`Connection interrupted. Retrying learner photo (attempt ${attempt + 1} of ${MAX_LEARNER_UPLOAD_ATTEMPTS})…`);
            await new Promise((resolve) => window.setTimeout(resolve, 1200));
            continue;
          }

          if (retryable) {
            throw new Error("The connection to the school server was interrupted. The learner photo upload was tried three times. Please try again. The learner's existing photo has been kept.");
          }
          throw uploadError;
        }
      }

      if (!uploadedUrl) throw new Error("The learner photo could not be uploaded. The existing photo has been kept.");
      setPhotoUrl(uploadedUrl);
      setPhotoUploadProgress(100);
      setPhotoUploadStage("Photo uploaded successfully");
    } catch (error) {
      console.error("Learner photo upload failed", error);
      setPhotoUploadError(error instanceof Error ? error.message : "Photo upload failed. Please try again.");
      setPhotoPreview(null);
      URL.revokeObjectURL(previewUrl);
      setPhotoUploadStage("Upload failed — existing photo unchanged");
    } finally {
      setPhotoUploading(false);
    }
  }

  async function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoUploadError("Choose a JPG, PNG or WEBP image.");
      event.target.value = "";
      return;
    }
    setPhotoUploading(true);
    setPhotoUploadError(null);
    try {
      const prepared = await preparePassportPhoto(file);
      await uploadPreparedPhoto(prepared);
    } catch (error) {
      setPhotoUploadError(error instanceof Error ? error.message : "Photo processing failed. Please try again.");
      setPhotoUploading(false);
    } finally {
      event.target.value = "";
    }
  }

  useEffect(() => {
    if (!cameraOpen) return;
    let cancelled = false;
    async function openCamera() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera access is not supported here. Use the photo upload option instead.");
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        cameraStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (error) {
        setCameraError(error instanceof Error ? error.message : "Unable to open the camera. Check browser permissions.");
      }
    }
    void openCamera();
    return () => {
      cancelled = true;
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    };
  }, [cameraOpen]);

  function closeCamera() {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    setCameraOpen(false);
    setCameraError(null);
  }

  async function captureLearnerPhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError("The camera is not ready yet. Please wait a moment.");
      return;
    }
    setPhotoUploading(true);
    setPhotoUploadError(null);
    try {
      const prepared = await canvasToPassportFile(video, video.videoWidth, video.videoHeight);
      closeCamera();
      await uploadPreparedPhoto(prepared);
    } catch (error) {
      setPhotoUploadError(error instanceof Error ? error.message : "Could not capture this photo.");
      setPhotoUploading(false);
    }
  }

  useEffect(() => {
    if (!state?.success) return;
    setSuccessMessage(isEdit ? "Learner record updated successfully." : "Learner admitted successfully.");
    const timer = window.setTimeout(() => {
      router.push("/admin/learners");
      router.refresh();
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [state?.success, router, isEdit]);

  const nextStep = () => { setValidationError(null); setStep((s) => Math.min(s + 1, 4)); };
  const prevStep = () => { setValidationError(null); setStep((s) => Math.max(s - 1, 1)); };

  useEffect(() => {
    if (state?.error) {
      const message = state.error.toLowerCase();
      if (/guardian|parent|contact|phone|emergency/.test(message)) setStep(4);
      else if (/class|stream/.test(message)) setStep(2);
      else setStep(1);
    }
  }, [state?.error]);

  useEffect(() => {
    if (validationError || (state?.error && !serverErrorDismissed)) errorSummaryRef.current?.focus();
  }, [validationError, state?.error, serverErrorDismissed]);

  const dob = initialData?.dateOfBirth ? new Date(initialData.dateOfBirth).toISOString().split('T')[0] : "";
  const appDate = initialData?.applicationDate ? new Date(initialData.applicationDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
  const admDate = initialData?.admissionDate ? new Date(initialData.admissionDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
      e.preventDefault();
    }
  };

  const handleSubmitClick = () => {
    if (photoUploading || !formRef.current) return;
    setServerErrorDismissed(false);
    const form = formRef.current;
    const value = (name: string) => String((form.elements.namedItem(name) as HTMLInputElement | null)?.value || "").trim();
    const required = [
      { name: "firstName", label: "First name", step: 1 },
      { name: "lastName", label: "Last name", step: 1 },
      { name: "sex", label: "Sex", step: 1 },
      { name: "dateOfBirth", label: "Date of birth", step: 1 },
      { name: "admissionDate", label: "Admission date", step: 1 },
      { name: "classLevel", label: "Class", step: 2 },
    ];
    const missing = required.find((field) => !value(field.name));
    if (missing) {
      setStep(missing.step);
      setValidationError(missing.label + " is required. Complete it before submitting.");
      return;
    }
    const parentPairs = [
      { name: "fatherName", phone: "fatherPhone", label: "Father / first guardian" },
      { name: "motherName", phone: "motherPhone", label: "Mother / second guardian" },
    ];
    const hasParentContact = parentPairs.some((parent) => value(parent.name) && value(parent.phone));
    if (!hasParentContact) {
      setStep(4);
      setValidationError("Enter at least one parent or guardian full name and their own contact number.");
      return;
    }
    const incompleteParent = parentPairs.find((parent) => Boolean(value(parent.name)) !== Boolean(value(parent.phone)));
    if (incompleteParent) {
      setStep(4);
      setValidationError("Complete both the name and contact number for " + incompleteParent.label + ", or leave both blank.");
      return;
    }
    if (Boolean(value("emergencyName")) !== Boolean(value("emergencyPhone"))) {
      setStep(4);
      setValidationError("Enter both the emergency contact name and phone number, or leave both blank.");
      return;
    }
    if (!photoUrl) {
      setStep(1);
      setValidationError("A learner passport photo is required before admission can be submitted.");
      return;
    }
    const phones = ["fatherPhone", "motherPhone", "emergencyPhone", "lc1Contact"].map((name) => ({ name, value: value(name) })).filter((item) => item.value);
    const invalidPhone = phones.find((phone) => !/^\d{10}$/.test(phone.value));
    if (invalidPhone) {
      setStep(invalidPhone.name === "lc1Contact" ? 3 : 4);
      setValidationError("Contact numbers must contain exactly 10 digits, with no spaces or country code.");
      return;
    }
    setValidationError(null);
    setShowConfirm(true);
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (photoUploading) {
      e.preventDefault();
      return;
    }
    if (!confirmedSubmitRef.current) {
      e.preventDefault();
      handleSubmitClick();
      return;
    }
    confirmedSubmitRef.current = false;
  };

  const classOptions = ["Daycare", "Baby Class", "Middle Class", "Top Class", "P1", "P2", "P3", "P4", "P5", "P6", "P7"];

  return (
    <>
      <form 
        noValidate
        ref={formRef}
        action={formAction} 
        onSubmit={handleFormSubmit}
        onChange={() => { setValidationError(null); if (state?.error) setServerErrorDismissed(true); }}
        onKeyDown={handleKeyDown} 
        className="w-full min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
      >
        {initialData?.id && <input type="hidden" name="id" value={initialData.id} />}
        {initialData?.photoUrl && <input type="hidden" name="existingPhoto" value={initialData.photoUrl} />}
        <input type="hidden" name="photoUrl" value={photoUrl} />

        <div className="grid grid-cols-4 gap-1 border-b border-gray-200 bg-gray-50 px-2 py-3 text-center text-[10px] font-semibold text-gray-500 sm:px-4 sm:text-xs">
          <span className={step >= 1 ? "text-primary" : ""}>1. Bio</span>
          <span className={step >= 2 ? "text-primary" : ""}>2. Class</span>
          <span className={step >= 3 ? "text-primary" : ""}>3. Location</span>
          <span className={step >= 4 ? "text-primary" : ""}>4. Health & Parents</span>
        </div>

        {(validationError || (state?.error && !serverErrorDismissed)) && (
          <div ref={errorSummaryRef} tabIndex={-1} role="alert" aria-live="assertive" className="border-b border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 outline-none">
            <p className="font-bold">Please check the admission form</p>
            <p className="mt-1">{validationError || state?.error}</p>
            <p className="mt-1 text-xs">The form has moved to the relevant section. Correct the information and try again. Your entered details have not been cleared.</p>
          </div>
        )}
        <div className="min-w-0 space-y-6 p-3 sm:p-6">
          
          {/* STEP 1: BIO */}
          <div data-step="1" className={step === 1 ? "block" : "hidden"}>
            <h2 className="text-lg font-bold text-primary mb-4">Learner Bio & Photo</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1">Learner Passport Photo *</label>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => { setCameraError(null); setCameraOpen(true); }} disabled={photoUploading} className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60">
                    Take Photo
                  </button>
                  <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
                    Upload Photo
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      disabled={photoUploading}
                      className="sr-only"
                    />
                  </label>
                </div>
                <p className="mt-2 text-xs text-gray-500">Required for admission. Portrait 3:4 photo, automatically resized and compressed to 200 KB or less.</p>
                {photoUploading && <div role="status" aria-live="polite" className="mt-2 space-y-1 text-xs font-semibold text-blue-700"><div className="flex justify-between gap-2"><span>{photoUploadStage || "Preparing and uploading photo…"}</span><span>{photoUploadProgress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-blue-100"><div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: photoUploadProgress + "%" }} /></div></div>}
                {photoUploadError && <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{photoUploadError}</p>}
                {(photoPreview || photoUrl) && (
                  <div className="mt-3 flex items-center gap-3">
                    <img src={photoPreview || photoUrl} alt="Learner passport photo preview" className="h-24 w-[4.5rem] rounded-lg border border-gray-200 bg-gray-50 object-cover" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-green-700">{photoPreview ? "Photo ready to upload" : initialData?.photoUrl === photoUrl ? "Current photo" : "Photo uploaded successfully"}</p>
                      <p className="text-xs text-gray-500">JPEG · 3:4 passport format · max 200 KB</p>
                      {photoPreview && <button type="button" onClick={() => { setPhotoPreview((previous) => { if (previous) URL.revokeObjectURL(previous); return null; }); setPhotoUrl(initialData?.photoUrl || ""); }} className="mt-1 text-xs font-semibold text-red-700 underline">Discard new photo</button>}
                    </div>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Admission Number <span className="font-normal text-gray-500">(optional — auto-generated if blank)</span></label>
                <input name="admissionNo" defaultValue={initialData?.admissionNo} placeholder="Leave blank to generate the next KDC number" className="min-h-11 w-full min-w-0 rounded-lg border border-primary/50 bg-blue-50/30 px-3 py-2.5 text-sm font-bold text-primary" />
                <p className="text-[10px] text-gray-500 mt-1">Auto-generated, but you can override if needed.</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Application Date <span className="font-normal text-gray-500">(optional)</span></label>
                <p className="mb-1 text-xs text-gray-500">Date the learner applied to join the school.</p>
                <input type="date" name="applicationDate" defaultValue={appDate} className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Admission Date *</label>
                <p className="mb-1 text-xs text-gray-500">The date the learner officially starts at the school.</p>
                <input type="date" name="admissionDate" defaultValue={admDate} required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <select name="status" defaultValue={initialData?.status || "ACTIVE"} className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20">
                  <option value="ACTIVE">Active</option>
                  <option value="SUSPENDED">Suspended</option>
                  <option value="GRADUATED">Graduated</option>
                  <option value="TRANSFERRED">Transferred</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">First Name *</label>
                <input name="firstName" defaultValue={initialData?.firstName} placeholder="Enter learner’s first name" required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Middle Name</label>
                <input name="middleName" defaultValue={initialData?.middleName} placeholder="Enter middle name, if any" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Last Name *</label>
                <input name="lastName" defaultValue={initialData?.lastName} placeholder="Enter learner’s surname" required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Sex *</label>
                <select name="sex" defaultValue={initialData?.sex || ""} required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20">
                  <option value="">Select...</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Date of Birth *</label>
                <input type="date" name="dateOfBirth" defaultValue={dob} max={new Date().toISOString().split("T")[0]} required className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Religion</label>
                <input name="religion" defaultValue={initialData?.religion} placeholder="Enter religion, if provided" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Nationality</label>
                <input name="nationality" defaultValue={initialData?.nationality || "Ugandan"} placeholder="e.g. Ugandan" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium mb-1 text-red-600">Medical Alert / Allergies</label>
                <input name="medicalAlert" defaultValue={initialData?.medicalAlert} placeholder="e.g. Severe Asthma - Carries Inhaler" className="min-h-11 w-full min-w-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-100" />
              </div>
            </div>
          </div>

          {/* STEP 2: CLASS & TRANSPORT */}
          <div data-step="2" className={step === 2 ? "block" : "hidden"}>
            <h2 className="text-lg font-bold text-primary mb-4">Class & Transport</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1">Class Level *</label>
                <SearchableSelect 
                  name="classLevel" 
                  options={classOptions} 
                  value={classLevel} 
                  onChange={(value) => { setClassLevel(value); setSelectedStream(""); }} 
                  placeholder="Search Class..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Stream</label>
                <select name="stream" value={selectedStream} onChange={(event) => setSelectedStream(event.target.value)} className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20">
                  <option value="">Not allocated yet</option>
                  {streams.filter((stream) => stream.classLevel === classLevel).map((stream) => <option key={stream.classLevel + "-" + stream.name} value={stream.name}>{stream.classLevel} {stream.name}</option>)}
                  {initialData?.stream && !streams.some((stream) => stream.classLevel === classLevel && stream.name === initialData.stream) && <option value={initialData.stream}>{initialData.stream} (current allocation)</option>}
                </select>
                <p className="mt-1 text-xs text-gray-500">Choose a class first. Streams are managed by Admin; you can allocate one now or assign it later.</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Boarding Status</label>
                <select name="boardingStatus" defaultValue={initialData?.boardingStatus || "DAY"} className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20">
                  <option value="DAY">Day Scholar</option>
                  <option value="BOARDER">Boarder</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Bus Route</label>
                <input name="busRoute" defaultValue={initialData?.busRoute} placeholder="e.g. Route A" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <label className="flex min-h-11 items-start gap-3 text-sm font-semibold text-amber-950">
                  <input
                    type="checkbox"
                    name="canGoHomeAlone"
                    defaultChecked={initialData?.canGoHomeAlone === true}
                    className="mt-0.5 h-5 w-5 rounded border-amber-400 text-amber-700 focus:ring-amber-500"
                  />
                  <span>Approved to go home alone</span>
                </label>
                <p className="mt-2 pl-8 text-xs leading-relaxed text-amber-800">
                  Only enable this when the school has confirmed permission. Otherwise, Gatekeeper must verify a registered authorised collector.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">House / Team</label>
                <input name="house" defaultValue={initialData?.house} placeholder="e.g. Lions, Eagles" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
            </div>
          </div>

          {/* STEP 3: LOCATION */}
          <div data-step="3" className={step === 3 ? "block" : "hidden"}>
            <h2 className="text-lg font-bold text-primary mb-4">Location & Origin</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1">Country</label>
                <input name="country" defaultValue={initialData?.country || "Uganda"} className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">District</label>
                <input name="district" defaultValue={initialData?.district} placeholder="e.g. Kyenjojo" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Subcounty / Town Council</label>
                <input name="subcounty" defaultValue={initialData?.subcounty} placeholder="Enter subcounty or town council" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Parish</label>
                <input name="parish" defaultValue={initialData?.parish} placeholder="Enter parish" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Village</label>
                <input name="village" defaultValue={initialData?.village} placeholder="Enter village" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">LC1 Chairperson Name</label>
                <input name="lc1Name" defaultValue={initialData?.lc1Name} placeholder="Enter LC1 chairperson’s name" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">LC1 Contact</label>
                <input name="lc1Contact" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} pattern="[0-9]{10}" defaultValue={initialData?.lc1Contact} placeholder="10-digit phone number" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
            </div>
          </div>

          {/* STEP 4: HEALTH & PARENTS */}
          <div data-step="4" className={step === 4 ? "block" : "hidden"}>
            <h2 className="text-lg font-bold text-primary mb-2">Health & Parents</h2>
            <p className="mb-4 text-xs leading-relaxed text-gray-600">Enter each parent or guardian name exactly as the family uses it, together with that person’s own 10-digit contact number. These are the details the parent will use to verify their self-registration. Keep them accurate. After a parent account exists, Admin can update the account and its linked learners in the existing Parent section. Emergency contact details are separate.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-1">Known Sickness / Chronic Illness</label>
                <input name="sickness" defaultValue={initialData?.sickness} placeholder="e.g. Asthma" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Blood Group</label>
                <input name="bloodGroup" defaultValue={initialData?.bloodGroup} placeholder="e.g. O+, if known" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Emergency Contact Name</label>
                <input name="emergencyName" defaultValue={initialData?.emergencyName} placeholder="Enter emergency contact’s full name" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Emergency Contact Phone</label>
                <input name="emergencyPhone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} pattern="[0-9]{10}" defaultValue={initialData?.emergencyPhone} placeholder="10-digit phone number" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Father / Guardian Full Name</label>
                <input name="fatherName" defaultValue={initialData?.fatherName} placeholder="Enter the first parent / guardian full name as recorded" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Father / Guardian Contact Number</label>
                <input name="fatherPhone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} pattern="[0-9]{10}" defaultValue={initialData?.fatherPhone} placeholder="10-digit phone number" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mother / Second Guardian Full Name</label>
                <input name="motherName" defaultValue={initialData?.motherName} placeholder="Enter the second parent / guardian full name as recorded" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mother / Second Guardian Contact Number</label>
                <input name="motherPhone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} pattern="[0-9]{10}" defaultValue={initialData?.motherPhone} placeholder="10-digit phone number" className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
            </div>
          </div>

        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-3 py-4 sm:px-4">
          <div>
            {step > 1 && (
              <button type="button" onClick={prevStep} className="min-h-11 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100">
                &larr; Back
              </button>
            )}
          </div>
          
          <div>
            {step < 4 ? (
              <button type="button" onClick={nextStep} className="min-h-11 rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-dark">
                Next Step &rarr;
              </button>
            ) : (
              <button type="button" onClick={handleSubmitClick} disabled={photoUploading} className="min-h-11 rounded-lg bg-accent px-6 py-2 text-sm font-semibold text-white shadow-md hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-60">
                {photoUploading ? "Uploading photo…" : isEdit ? "Save Changes" : "Save Learner"}
              </button>
            )}
          </div>
        </div>

        {successMessage && <p role="status" aria-live="polite" className="border-t border-emerald-200 bg-emerald-50 p-3 text-center text-sm font-semibold text-emerald-800">{successMessage} Returning to learner records…</p>}
      </form>

      {cameraOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-gray-950/80 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Take learner passport photo">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
              <div>
                <h3 className="font-bold text-gray-900">Take Learner Photo</h3>
                <p className="text-xs text-gray-500">Keep the learner centered in the portrait frame.</p>
              </div>
              <button type="button" onClick={closeCamera} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700">Close</button>
            </div>
            <div className="bg-gray-950 p-3">
              <div className="mx-auto aspect-[3/4] w-full max-w-[270px] overflow-hidden rounded-xl bg-black">
                <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
              </div>
              <p className="mt-2 text-center text-xs text-gray-200">Portrait crop preview · 3:4 ratio</p>
            </div>
            {cameraError && <p role="alert" className="px-4 pt-3 text-sm text-red-700">{cameraError}</p>}
            <div className="flex justify-end gap-2 p-4">
              <button type="button" onClick={closeCamera} className="min-h-11 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">Cancel</button>
              <button type="button" onClick={captureLearnerPhoto} disabled={photoUploading || Boolean(cameraError)} className="min-h-11 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {photoUploading ? "Processing…" : "Capture Photo"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm transition-opacity">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-6 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">{isEdit ? "Confirm learner update" : "Confirm admission"}</h3>
              <p className="text-sm text-gray-500 mb-6">{isEdit ? "Confirm that you want to update this learner record." : "Confirm that you want to submit this learner admission."}</p>
              
              <div className="flex gap-3 justify-center w-full">
                <button onClick={() => setShowConfirm(false)} className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition">
                  Cancel
                </button>
                <button onClick={() => { setShowConfirm(false); confirmedSubmitRef.current = true; formRef.current?.requestSubmit(); }} className="flex-1 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark transition">
                  {isEdit ? "Confirm & Save" : "Confirm Admission"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}