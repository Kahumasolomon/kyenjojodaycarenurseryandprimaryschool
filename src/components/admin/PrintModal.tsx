"use client";

import { useState, useRef } from "react";

export default function PrintModal({
  title,
  type,
  learner,
  learners,
  buttonText = "Print",
  buttonStyle = "primary",
  logoPath = "/logo.png",
  motto = "",
  schoolName = "School",
  location = "",
  phone = "",
  email = ""
}: {
  title: string;
  type: "blank" | "filled" | "list";
  learner?: any;
  learners?: any[];
  buttonText?: string;
  buttonStyle?: "primary" | "icon";
  logoPath?: string;
  motto?: string;
  schoolName?: string;
  location?: string;
  phone?: string;
  email?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const documentRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!documentRef.current) return;
    setIsGenerating(true);
    try {
      await Promise.all(Array.from(documentRef.current.querySelectorAll("img")).map(async (img) => {
        if (!img.complete) await new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        });
        if (img.decode) await img.decode().catch(() => undefined);
      }));
      const html2pdf = (await import("html2pdf.js")).default;
      
      const opt = {
        margin:       10, 
        filename:     `${title.replace(/\s+/g, '_')}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, allowTaint: true, letterRendering: true, backgroundColor: '#ffffff' },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak:    { mode: ['avoid-all', 'css'] }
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
  const printDate = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const Field = ({ label, value }: { label: string; value?: string | null }) => (
    <td className="w-1/2 py-1 align-bottom">
      <span className="font-bold text-[10px]">{label}:</span>{" "}
      <span className="border-b border-gray-500 inline-block w-[55%] pl-2 text-gray-800 text-[10px] break-words">
        {type === "filled" ? (value || "") : ""}
      </span>
    </td>
  );

  return (
    <>
      {buttonStyle === "icon" ? (
        <button onClick={() => setIsOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
          <svg className="w-3.5 h-3.5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
          Print
        </button>
      ) : (
        <button onClick={() => setIsOpen(true)} className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
          <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
          {buttonText}
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-gray-900/80 backdrop-blur-sm print:hidden">
          <div className="flex flex-col gap-3 border-b bg-white px-3 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <h2 className="text-lg font-bold text-gray-800">{title}</h2>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <button onClick={() => setIsOpen(false)} className="min-h-11 rounded-lg px-3 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-400">Close</button>
              <button onClick={handleDownload} disabled={isGenerating} className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-black focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                {isGenerating ? "Saving..." : "Download PDF"}
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
            <div className="mx-auto w-full min-w-0 max-w-[210mm] bg-white p-4 shadow-xl sm:min-h-[297mm] sm:p-8">
              
              <div ref={documentRef} className="bg-white text-black font-sans w-full text-xs">
                
                {/* HEADER */}
                <table className="w-full border-collapse border-b-4 pb-4 mb-4" style={{ borderBottomColor: '#1E40AF' }}>
                  <tbody>
                    <tr>
                      <td className="w-[20%] align-middle">
                        <img src={logoPath || "/logo.png"} alt="School logo" style={{ height: '50px', width: 'auto', objectFit: 'contain', maxWidth: '100px' }} crossOrigin="anonymous" />
                      </td>
                      <td className="w-[60%] align-middle text-center">
                        <h1 className="text-lg font-serif font-bold uppercase leading-tight" style={{ color: '#1E40AF' }}>{schoolName}</h1>
                        <p className="text-[8px] text-gray-600 mt-1">{[location, phone, email].filter(Boolean).join(" | ")}</p>
                        {motto && <p className="text-[9px] font-bold italic mt-1" style={{ color: '#A21CAF' }}>“{motto}”</p>}
                        <h2 className="mt-1 text-[10px] font-bold border px-3 py-1 inline-block" style={{ borderColor: '#1E40AF', color: '#1E40AF' }}>{title.toUpperCase()}</h2>
                      </td>
                      <td className="w-[20%] align-middle text-right">
                        {(type === "blank" || type === "filled") && (
                          <div style={{ width: '60px', height: '70px', border: '1px solid #9CA3AF', marginLeft: 'auto', overflow: 'hidden' }}>
                            {type === "filled" && learner?.photoUrl ? (
                              <img src={learner.photoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} alt="Passport" crossOrigin="anonymous" />
                            ) : (
                              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '7px', color: '#9CA3AF', textAlign: 'center' }}>Affix Photo<br/>Here</div>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* FORM SECTIONS */}
                {(type === "blank" || type === "filled") && (
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-bold bg-gray-100 p-1 border border-gray-400 mb-1 text-[10px]">1. LEARNER BIO DATA</h3>
                      <table className="w-full">
                        <tbody>
                          <tr><Field label="Admission No" value={learner?.admissionNo} /><Field label="Application Date" value={appDate} /></tr>
                          <tr><Field label="First Name" value={learner?.firstName} /><Field label="Admission Date" value={admDate} /></tr>
                          <tr><Field label="Middle Name" value={learner?.middleName} /><Field label="Date of Birth" value={dob} /></tr>
                          <tr><Field label="Last Name" value={learner?.lastName} /><Field label="Sex" value={learner?.sex} /></tr>
                          <tr><Field label="Class Level" value={learner?.classLevel} /><Field label="Stream" value={learner?.stream} /></tr>
                          <tr><Field label="Boarding" value={learner?.boardingStatus} /><Field label="Bus Route" value={learner?.busRoute} /></tr>
                          <tr><Field label="Nationality" value={learner?.nationality} /><Field label="Religion" value={learner?.religion} /></tr>
                          <tr><Field label="House/Team" value={learner?.house} /><Field label="Status" value={learner?.status} /></tr>
                        </tbody>
                      </table>
                    </div>

                    <div>
                      <h3 className="font-bold bg-gray-100 p-1 border border-gray-400 mb-1 text-[10px]">2. LOCATION & ORIGIN</h3>
                      <table className="w-full">
                        <tbody>
                          <tr><Field label="Country" value={learner?.country} /><Field label="District" value={learner?.district} /></tr>
                          <tr><Field label="Subcounty" value={learner?.subcounty} /><Field label="Parish" value={learner?.parish} /></tr>
                          <tr><Field label="Village" value={learner?.village} /><Field label="LC1 Chairperson" value={learner?.lc1Name} /></tr>
                          <tr><Field label="LC1 Contact" value={learner?.lc1Contact} /><td className="w-1/2"></td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div>
                      <h3 className="font-bold bg-gray-100 p-1 border border-gray-400 mb-1 text-[10px]">3. HEALTH & SPECIAL NEEDS</h3>
                      <table className="w-full">
                        <tbody>
                          <tr><Field label="Known Sickness" value={learner?.sickness} /><Field label="Allergies" value={learner?.allergies} /></tr>
                          <tr><Field label="Special Needs" value={learner?.specialNeeds} /><Field label="Blood Group" value={learner?.bloodGroup} /></tr>
                          <tr><Field label="Emergency Name" value={learner?.emergencyName} /><Field label="Emergency Phone" value={learner?.emergencyPhone} /></tr>
                          <tr><Field label="Medical Alert" value={learner?.medicalAlert} /><td className="w-1/2"></td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div>
                      <h3 className="font-bold bg-gray-100 p-1 border border-gray-400 mb-1 text-[10px]">4. PARENT / GUARDIAN DETAILS</h3>
                      <table className="w-full">
                        <tbody>
                          <tr><Field label="Father's Name" value={learner?.fatherName} /><Field label="Father's Phone" value={learner?.fatherPhone} /></tr>
                          <tr><Field label="Father's Job" value={learner?.fatherOccupation} /><td className="w-1/2"></td></tr>
                          <tr><Field label="Mother's Name" value={learner?.motherName} /><Field label="Mother's Phone" value={learner?.motherPhone} /></tr>
                          <tr><Field label="Mother's Job" value={learner?.motherOccupation} /><td className="w-1/2"></td></tr>
                        </tbody>
                      </table>
                    </div>

                    <div>
                      <h3 className="font-bold bg-gray-100 p-1 border border-gray-400 mb-1 text-[10px]">5. ACADEMIC BACKGROUND</h3>
                      <table className="w-full">
                        <tbody>
                          <tr><Field label="Previous School" value={learner?.previousSchool} /><Field label="Last Class" value={learner?.lastClass} /></tr>
                          <tr><Field label="Reason for Transfer" value={learner?.reasonForTransfer} /><td className="w-1/2"></td></tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* FILTERED LIST */}
                {type === "list" && (
                  <>
                    <table className="w-full border-collapse mb-4 text-[10px]">
                      <thead>
                        <tr className="bg-gray-200">
                          <th className="border border-gray-400 px-2 py-1 text-left font-bold">Adm No</th>
                          <th className="border border-gray-400 px-2 py-1 text-left font-bold">Name</th>
                          <th className="border border-gray-400 px-2 py-1 text-left font-bold">Class</th>
                          <th className="border border-gray-400 px-2 py-1 text-left font-bold">Boarding</th>
                          <th className="border border-gray-400 px-2 py-1 text-left font-bold">Fee Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {learners && learners.length > 0 ? (
                          learners.map((l) => {
                            const billed = l.invoices?.reduce((s: number, i: any) => s + i.amount, 0) || 0;
                            const paid = l.invoices?.reduce((s: number, i: any) => s + i.payments.reduce((ps: number, p: any) => ps + p.amount, 0), 0) || 0;
                            const bal = billed - paid;
                            return (
                              <tr key={l.id} style={{ pageBreakInside: 'avoid' }}>
                                <td className="border border-gray-400 px-2 py-1">{l.admissionNo}</td>
                                <td className="border border-gray-400 px-2 py-1">{l.firstName} {l.lastName}</td>
                                <td className="border border-gray-400 px-2 py-1">{l.classLevel} {l.stream || ""}</td>
                                <td className="border border-gray-400 px-2 py-1">{l.boardingStatus === "BOARDER" ? "Boarder" : "Day"}</td>
                                <td className="border border-gray-400 px-2 py-1 font-semibold" style={{ color: bal > 0 ? '#dc2626' : '#16a34a' }}>
                                  {bal > 0 ? `${bal.toLocaleString()} UGX` : "Cleared"}
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={5} className="border border-gray-400 px-2 py-4 text-center text-gray-500">
                              No learners found for this filter.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                    <div className="text-right text-[9px] text-gray-500 italic mt-2">
                      Total Learners: {learners?.length || 0} | Printed on: {printDate}
                    </div>
                  </>
                )}

                {/* SIGNATURES */}
                <table className="w-full mt-10 pt-4">
                  <tbody>
                    <tr>
                      {(type === "blank" || type === "filled") && (
                        <td className="w-1/2 text-center align-bottom">
                          <div className="border-t border-gray-500 mb-1 w-48 mx-auto"></div>
                          <p className="font-semibold text-[9px]">Parent / Guardian Signature</p>
                        </td>
                      )}
                      <td className={`${type === "list" ? 'w-full text-right' : 'w-1/2 text-center'} align-bottom`}>
                        <div className={`border-t border-gray-500 mb-1 w-48 mx-auto ${type === "list" ? 'mr-0' : ''}`}></div>
                        <p className="font-semibold text-[9px]">Head Teacher's Signature & Stamp</p>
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