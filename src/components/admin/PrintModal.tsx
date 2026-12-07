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
        margin:       10, // 10mm margin
        filename:     `${title.replace(/\s+/g, '_')}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, allowTaint: true, letterRendering: true, backgroundColor: '#ffffff' },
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
  const admDate = learner?.admissionDate ? new Date(learner.admissionDate).toLocaleDateString() : "";
  const appDate = learner?.applicationDate ? new Date(learner.applicationDate).toLocaleDateString() : "";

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
        <div className="fixed inset-0 z-[100] flex flex-col bg-gray-900/80 backdrop-blur-sm print:hidden">
          <div className="flex items-center justify-between bg-white px-4 py-3 shadow-sm border-b">
            <div>
              <h2 className="text-lg font-bold text-gray-800">{title}</h2>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => setIsOpen(false)} className="rounded-md px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 transition">Close</button>
              <button onClick={handleDownload} disabled={isGenerating} className="flex items-center gap-2 rounded-md bg-gray-900 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-black transition disabled:opacity-50">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                {isGenerating ? "Saving..." : "Download PDF"}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex justify-center">
            <div className="bg-white shadow-xl w-full max-w-[210mm] min-h-[297mm] p-8">
              
              {/* PDF CONTENT - Using Tables for perfect rendering */}
              <div ref={documentRef} className="bg-white text-black font-sans w-full">
                
                {/* HEADER TABLE */}
                <table className="w-full border-b-4 border-black pb-4 mb-6" style={{ borderBottom: '4px solid #1E40AF' }}>
                  <tbody>
                    <tr>
                      <td className="w-1/4 align-middle">
                        <img src="/logo.png" alt="Logo" style={{ height: '80px', width: 'auto', objectFit: 'contain' }} crossOrigin="anonymous" />
                      </td>
                      <td className="w-2/4 align-middle text-center">
                        <h1 className="text-2xl font-serif font-bold uppercase leading-tight" style={{ color: '#1E40AF' }}>Kyenjojo Daycare Nursery and Primary School</h1>
                        <p className="text-[10px] text-gray-600 mt-1">P.O. Box XXX, Kyenjojo, Uganda | Tel: 0783763036 / 0780448005</p>
                        <p className="text-xs font-bold italic mt-1" style={{ color: '#A21CAF' }}>"Education is an investment"</p>
                        <h2 className="mt-2 text-xs font-bold border border-black px-3 py-1 inline-block">{title.toUpperCase()}</h2>
                      </td>
                      <td className="w-1/4 align-middle text-right">
                        <div style={{ width: '80px', height: '96px', border: '1px solid #9CA3AF', marginLeft: 'auto', overflow: 'hidden', borderRadius: '4px' }}>
                          {learner?.photoUrl ? (
                            <img src={learner.photoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} alt="Passport" crossOrigin="anonymous" />
                          ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '8px', color: '#9CA3AF', textAlign: 'center' }}>Affix Photo<br/>Here</div>
                          )}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* 1. BIO TABLE */}
                <h3 className="font-bold bg-gray-200 p-1 border border-black mb-2 text-xs">1. LEARNER BIO DATA</h3>
                <table className="w-full mb-4">
                  <tbody>
                    <tr>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">Admission No:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{learner?.admissionNo || ""}</span></td>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">Admission Date:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{admDate}</span></td>
                    </tr>
                    <tr>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">Class:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{learner ? `${learner.classLevel} ${learner.stream || ""}` : ""}</span></td>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">Boarding:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{learner?.boardingStatus || "DAY"}</span></td>
                    </tr>
                    <tr>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">First Name:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{learner?.firstName || ""}</span></td>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">Middle Name:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{learner?.middleName || ""}</span></td>
                    </tr>
                    <tr>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">Last Name:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{learner?.lastName || ""}</span></td>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">Date of Birth:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{dob}</span></td>
                    </tr>
                  </tbody>
                </table>

                {/* 2. PARENTS TABLE */}
                <h3 className="font-bold bg-gray-200 p-1 border border-black mb-2 text-xs">2. PARENT / GUARDIAN DETAILS</h3>
                <table className="w-full mb-4">
                  <tbody>
                    <tr>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">Father's Name:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{learner?.fatherName || ""}</span></td>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">Father's Phone:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{learner?.fatherPhone || ""}</span></td>
                    </tr>
                    <tr>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">Mother's Name:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{learner?.motherName || ""}</span></td>
                      <td className="w-1/2 py-1"><span className="font-bold text-xs">Mother's Phone:</span> <span className="border-b border-gray-500 inline-block w-48 pl-2">{learner?.motherPhone || ""}</span></td>
                    </tr>
                  </tbody>
                </table>

                {/* SIGNATURES */}
                <table className="w-full mt-16 pt-8">
                  <tbody>
                    <tr>
                      <td className="w-1/2 text-center align-bottom">
                        <div className="border-t border-gray-500 mb-1 w-48 mx-auto"></div>
                        <p className="font-semibold text-[10px]">Parent / Guardian Signature</p>
                      </td>
                      <td className="w-1/2 text-center align-bottom">
                        <div className="border-t border-gray-500 mb-1 w-48 mx-auto"></div>
                        <p className="font-semibold text-[10px]">Head Teacher's Signature & Stamp</p>
                      </td>
                    </tr>
                  </tbody>
                </table>

              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}