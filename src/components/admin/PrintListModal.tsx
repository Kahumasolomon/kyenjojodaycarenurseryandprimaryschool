"use client";

import { useState, useRef } from "react";

export default function PrintListModal({ data, year, title, logoPath = "/logo.png", motto = "", schoolName = "School" }: { data: any[], year: string, title: string, logoPath?: string, motto?: string, schoolName?: string }) {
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
        margin:       10, // 10mm margin
        filename:     `${title.replace(/\s+/g, '_')}_${year}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'landscape' }
      };
      // @ts-ignore
      await html2pdf().set(opt).from(documentRef.current).save();
      setIsOpen(false);
    } catch (error) {
      alert("Failed to generate PDF.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <button onClick={() => setIsOpen(true)} className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 shadow-sm transition flex items-center gap-2">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
        Print PDF
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-gray-900/60 backdrop-blur-sm">
          <div className="flex flex-col gap-3 border-b bg-white px-3 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <h2 className="text-lg font-bold text-gray-800">Print Preview: {title} (A4 Landscape)</h2>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button onClick={() => setIsOpen(false)} className="min-h-11 rounded-lg px-3 py-2 text-sm font-semibold text-gray-600 transition hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-400">Cancel</button>
              <button onClick={handleDownload} disabled={isGenerating} className="min-h-11 rounded-lg bg-gray-900 px-4 py-2 font-bold text-white transition hover:bg-black focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                {isGenerating ? "Saving..." : "Download PDF"}
              </button>
            </div>
          </div>
          
          <div className="min-h-0 flex-1 overflow-auto p-3 sm:p-4">
            <div
              ref={documentRef} 
              className="bg-white p-4 shadow-xl text-sm w-full"
              style={{ 
                maxWidth: '277mm', // Safe width for A4 Landscape
                WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' 
              }}
            >
              <div className="mb-4 flex items-center justify-center gap-4 border-b-2 border-gray-800 pb-3">
                <img src={logoPath || "/logo.png"} alt="School logo" className="h-16 w-16 object-contain" crossOrigin="anonymous" />
                <div className="text-center">
                <h1 className="text-xl font-bold text-gray-900 uppercase">{schoolName}</h1>
                {motto && <p className="mt-1 text-xs italic text-gray-600">“{motto}”</p>}
                <p className="text-sm font-semibold">{title} - Year: {year || "All"}</p>
                <p className="text-xs text-gray-500 mt-1">Generated on: {new Date().toLocaleString()}</p>
                </div>
              </div>

              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border px-2 py-1">Adm No</th>
                    <th className="border px-2 py-1">Learner Name</th>
                    <th className="border px-2 py-1">Class</th>
                    <th className="border px-2 py-1">Sex</th>
                    <th className="border px-2 py-1 text-right">Billed (UGX)</th>
                    <th className="border px-2 py-1 text-right">Paid (UGX)</th>
                    <th className="border px-2 py-1 text-right font-bold">Balance (UGX)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((l, idx) => (
                    <tr key={idx}>
                      <td className="border px-2 py-1">{l.admissionNo}</td>
                      <td className="border px-2 py-1">{l.name}</td>
                      <td className="border px-2 py-1">{l.classLevel}</td>
                      <td className="border px-2 py-1">{l.sex}</td>
                      <td className="border px-2 py-1 text-right">{l.billed.toLocaleString()}</td>
                      <td className="border px-2 py-1 text-right text-green-700">{l.paid.toLocaleString()}</td>
                      <td className="border px-2 py-1 text-right font-bold text-red-600">{l.balance.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}