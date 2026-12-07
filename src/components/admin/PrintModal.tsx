"use client";

import { useState } from "react";

export default function PrintModal({
  title,
  type,
  learner,
  learners,
  buttonText = "Print",
  buttonStyle = "primary"
}: {
  title: string;
  type: "blank" | "filled" | "list";
  learner?: any;
  learners?: any[];
  buttonText?: string;
  buttonStyle?: "primary" | "icon";
}) {
  const [isOpen, setIsOpen] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const dob = learner?.dateOfBirth ? new Date(learner.dateOfBirth).toLocaleDateString() : "";
  const admDate = learner?.admissionDate ? new Date(learner.admissionDate).toLocaleDateString() : "";

  return (
    <>
      {buttonStyle === "icon" ? (
        <button onClick={() => setIsOpen(true)} className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition">
          <svg className="w-3.5 h-3.5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
          Print
        </button>
      ) : (
        <button onClick={() => setIsOpen(true)} className="flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 transition">
          <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
          {buttonText}
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-gray-900/80 backdrop-blur-sm print:bg-white print:static print:block">
          <div className="flex items-center justify-between bg-white px-4 py-3 shadow-sm border-b print:hidden">
            <div>
              <h2 className="text-lg font-bold text-gray-800">{title}</h2>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => setIsOpen(false)} className="rounded-md px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 transition">Close</button>
              <button onClick={handlePrint} className="flex items-center gap-2 rounded-md bg-gray-900 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-black transition">
                Print / Save as PDF
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex justify-center print:p-0 print:overflow-visible">
            {/* A4 Form Container */}
            <div className="bg-white w-full max-w-[210mm] p-8 sm:p-12 print:p-0 print:w-full print:max-w-none text-black">
              
              {/* Header */}
              <div className="flex items-center justify-between border-b-4 border-black pb-4 mb-6">
                <img src="/logo.png" alt="Logo" className="h-20 w-auto object-contain" />
                <div className="text-center flex-1 px-4">
                  <h1 className="text-2xl font-serif font-bold uppercase leading-tight">Kyenjojo Daycare Nursery and Primary School</h1>
                  <p className="text-[10px] mt-1">P.O. Box XXX, Kyenjojo, Uganda | Tel: 0783763036 / 0780448005</p>
                  <p className="text-xs font-bold italic mt-1">"Education is an investment"</p>
                  <h2 className="mt-2 text-xs font-bold border border-black px-3 py-1 inline-block">{title.toUpperCase()}</h2>
                </div>
                <div className="w-[80px] h-[96px] border border-black flex items-center justify-center overflow-hidden shrink-0">
                  {learner?.photoUrl ? (
                    <img src={learner.photoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Passport" />
                  ) : (
                    <span className="text-[8px] text-center">Affix<br/>Photo</span>
                  )}
                </div>
              </div>

              {/* Form Body */}
              {(type === "blank" || type === "filled") && (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-bold bg-gray-200 p-1 border border-black mb-2 text-xs">1. LEARNER BIO DATA</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">Admission No:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{learner?.admissionNo || ""}</span></div>
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">Admission Date:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{admDate}</span></div>
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">Class:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{learner ? `${learner.classLevel} ${learner.stream || ""}` : ""}</span></div>
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">Boarding:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{learner?.boardingStatus || "DAY"}</span></div>
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">First Name:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{learner?.firstName || ""}</span></div>
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">Middle Name:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{learner?.middleName || ""}</span></div>
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">Last Name:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{learner?.lastName || ""}</span></div>
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">Date of Birth:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{dob}</span></div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-bold bg-gray-200 p-1 border border-black mb-2 text-xs">2. PARENT / GUARDIAN DETAILS</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">Father's Name:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{learner?.fatherName || ""}</span></div>
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">Father's Phone:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{learner?.fatherPhone || ""}</span></div>
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">Mother's Name:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{learner?.motherName || ""}</span></div>
                      <div className="flex items-end"><span className="w-28 font-bold text-[11px]">Mother's Phone:</span> <span className="border-b border-black flex-1 pb-1 font-medium">{learner?.motherPhone || ""}</span></div>
                    </div>
                  </div>
                </div>
              )}

              {/* Signatures */}
              <div className="mt-16 flex justify-between items-end pt-8">
                <div className="text-center w-48">
                  <div className="border-t border-black mb-1"></div>
                  <p className="font-bold text-[10px]">Parent / Guardian Signature</p>
                </div>
                <div className="text-center w-48">
                  <div className="border-t border-black mb-1"></div>
                  <p className="font-bold text-[10px]">Head Teacher's Signature & Stamp</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}