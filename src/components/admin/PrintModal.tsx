"use client";

import { useState, useRef } from "react";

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
  const [isGenerating, setIsGenerating] = useState(false);
  const documentRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!documentRef.current) return;
    setIsGenerating(true);
    try {
      const html2pdf = (await import("html2pdf.js")).default;
      
      const opt = {
        margin:       0,
        filename:     `${title.replace(/\s+/g, '_')}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, allowTaint: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      // @ts-ignore
      await html2pdf().set(opt).from(documentRef.current).save();
      setIsOpen(false);
    } catch (error) {
      console.error("PDF generation failed", error);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const dob = learner?.dateOfBirth ? new Date(learner.dateOfBirth).toLocaleDateString() : "";

  return (
    <>
      {/* THE TRIGGER BUTTONS - Clean, compact, and professional */}
      {buttonStyle === "icon" ? (
        <button 
          onClick={() => setIsOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
        >
          <svg className="w-3.5 h-3.5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
          Print
        </button>
      ) : (
        <button 
          onClick={() => setIsOpen(true)}
          className="flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 transition"
        >
          <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
          {buttonText}
        </button>
      )}

      {/* THE PREVIEW MODAL */}
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          
          {/* MODAL HEADER */}
          <div className="flex items-center justify-between bg-white px-4 py-3 shadow-sm border-b">
            <div>
              <h2 className="text-lg font-bold text-gray-800">{title}</h2>
              <p className="text-xs text-gray-500">Preview and download as PDF</p>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setIsOpen(false)}
                className="rounded-md px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button 
                onClick={handleDownload}
                disabled={isGenerating}
                className="flex items-center gap-2 rounded-md bg-gray-900 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-black transition disabled:opacity-50"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                {isGenerating ? "Saving..." : "Download PDF"}
              </button>
            </div>
          </div>

          {/* SCROLLABLE DOCUMENT PREVIEW */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center">
            
            <div className="bg-white shadow-xl w-full max-w-[210mm] min-h-[297mm] relative overflow-hidden">
              
              {/* THIS IS THE ELEMENT THAT BECOMES THE PDF */}
              <div ref={documentRef} className="p-8 sm:p-12 bg-white text-sm font-sans text-gray-800 h-full">
                
                {/* ===== DOCUMENT HEADER ===== */}
                <div className="flex items-center justify-between border-b-2 border-gray-800 pb-4 mb-6">
                  <img src="/logo.png" alt="Logo" className="h-16 w-auto object-contain" />
                  <div className="text-center flex-1">
                    <h1 className="text-xl font-serif font-bold text-gray-900 uppercase leading-tight">Kyenjojo Daycare Nursery and Primary School</h1>
                    <p className="text-[10px] text-gray-600 mt-1">P.O. Box XXX, Kyenjojo, Uganda | Tel: 0783763036 / 0780448005</p>
                    <p className="text-xs font-semibold text-gray-700 italic mt-1">"Education is an investment"</p>
                    <h2 className="mt-2 text-xs font-bold border border-gray-800 inline-block px-3 py-1 text-gray-900">{title.toUpperCase()}</h2>
                  </div>
                  <div className="w-16 h-20 border border-dashed border-gray-400 flex items-center justify-center text-center text-[8px] text-gray-400 overflow-hidden">
                    {learner?.photoUrl ? (
                      <img src={learner.photoUrl} className="w-full h-full object-cover" alt="Passport" />
                    ) : (
                      <span>Affix Photo<br/>Here</span>
                    )}
                  </div>
                </div>

                {/* ===== MODE 1 & 2: BLANK OR FILLED FORM ===== */}
                {(type === "blank" || type === "filled") && (
                  <div className="space-y-4">
                    {/* 1. BIO */}
                    <div>
                      <h3 className="font-bold bg-gray-100 p-1 border border-gray-300 mb-2 text-xs">1. LEARNER BIO DATA</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Admission No:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.admissionNo || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Class:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner ? `${learner.classLevel} ${learner.stream || ""}` : ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">First Name:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.firstName || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Middle Name:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.middleName || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Last Name:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.lastName || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Date of Birth:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{dob}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Sex:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.sex || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Nationality:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.nationality || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Religion:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.religion || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Bus Route:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.busRoute || ""}</span></div>
                      </div>
                    </div>

                    {/* 2. LOCATION */}
                    <div>
                      <h3 className="font-bold bg-gray-100 p-1 border border-gray-300 mb-2 text-xs">2. LOCATION & ORIGIN</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">District:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.district || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Subcounty:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.subcounty || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Parish:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.parish || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Village:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.village || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">LC1 Chairperson:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.lc1Name || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">LC1 Contact:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.lc1Contact || ""}</span></div>
                      </div>
                    </div>

                    {/* 3. HEALTH */}
                    <div>
                      <h3 className="font-bold bg-gray-100 p-1 border border-gray-300 mb-2 text-xs">3. HEALTH & SPECIAL NEEDS</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Known Sickness:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.sickness || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Allergies:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.allergies || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Special Needs:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.specialNeeds || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Blood Group:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.bloodGroup || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Emergency Name:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.emergencyName || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Emergency Phone:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.emergencyPhone || ""}</span></div>
                      </div>
                    </div>

                    {/* 4. PARENTS */}
                    <div>
                      <h3 className="font-bold bg-gray-100 p-1 border border-gray-300 mb-2 text-xs">4. PARENT / GUARDIAN DETAILS</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Father's Name:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.fatherName || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Father's Phone:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.fatherPhone || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Father's Job:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.fatherOccupation || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Mother's Name:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.motherName || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Mother's Phone:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.motherPhone || ""}</span></div>
                        <div className="flex items-end"><span className="w-28 font-semibold text-gray-700 text-[11px]">Mother's Job:</span> <span className="border-b border-gray-400 flex-1 pb-1 font-medium">{learner?.motherOccupation || ""}</span></div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ===== MODE 3: FILTERED LIST ===== */}
                {type === "list" && (
                  <table className="w-full text-left border-collapse mt-4">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border border-gray-400 px-3 py-2 text-xs">Adm No</th>
                        <th className="border border-gray-400 px-3 py-2 text-xs">Name</th>
                        <th className="border border-gray-400 px-3 py-2 text-xs">Class</th>
                        <th className="border border-gray-400 px-3 py-2 text-xs">Sex</th>
                        <th className="border border-gray-400 px-3 py-2 text-xs">Fee Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {learners?.map((l) => {
                        const billed = l.invoices.reduce((s: number, i: any) => s + i.amount, 0);
                        const paid = l.invoices.reduce((s: number, i: any) => s + i.payments.reduce((ps: number, p: any) => ps + p.amount, 0), 0);
                        const bal = billed - paid;
                        return (
                          <tr key={l.id}>
                            <td className="border border-gray-400 px-3 py-1 text-xs">{l.admissionNo}</td>
                            <td className="border border-gray-400 px-3 py-1 text-xs">{l.firstName} {l.lastName}</td>
                            <td className="border border-gray-400 px-3 py-1 text-xs">{l.classLevel} {l.stream || ""}</td>
                            <td className="border border-gray-400 px-3 py-1 text-xs">{l.sex || "-"}</td>
                            <td className="border border-gray-400 px-3 py-1 text-xs">{bal > 0 ? `${bal.toLocaleString()} UGX` : "Cleared"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}

                {/* SIGNATURES */}
                <div className="mt-16 flex justify-between items-end pt-8">
                  <div className="text-center w-48">
                    <div className="border-t border-gray-500 mb-1"></div>
                    <p className="font-semibold text-gray-700 text-[10px]">Parent / Guardian Signature</p>
                  </div>
                  <div className="text-center w-48">
                    <div className="border-t border-gray-500 mb-1"></div>
                    <p className="font-semibold text-gray-700 text-[10px]">Head Teacher's Signature & Stamp</p>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}