"use client";

import { useState, useRef } from "react";

export default function InvoiceModal({ invoice, buttonStyle = "icon", logoPath = "/logo.png" }: { invoice: any, buttonStyle?: "icon" | "primary", logoPath?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const documentRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!documentRef.current) return;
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
      filename:     `Invoice_${invoice.learner.firstName}_${invoice.learner.lastName}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF:        { unit: 'mm', format: 'b5', orientation: 'portrait' }
    };
    // @ts-ignore
    await html2pdf().set(opt).from(documentRef.current).save();
    setIsOpen(false);
  };

  return (
    <>
      {buttonStyle === "icon" ? (
        <button onClick={() => setIsOpen(true)} className="rounded-md bg-indigo-50 text-indigo-600 px-2.5 py-1.5 text-xs font-bold hover:bg-indigo-100 transition">Invoice</button>
      ) : (
        <button onClick={() => setIsOpen(true)} className="bg-gray-900 text-white px-4 py-2 rounded text-sm font-bold hover:bg-black transition">View Invoice</button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/70 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="font-bold text-gray-800">Invoice Preview (B5)</h3>
              <div className="flex gap-2">
                <button onClick={() => setIsOpen(false)} className="px-3 py-1 text-sm font-semibold text-gray-500 hover:bg-gray-100 rounded">Close</button>
                <button onClick={handleDownload} className="bg-primary text-white px-4 py-1.5 rounded text-sm font-bold hover:bg-primary-dark">Download PDF</button>
              </div>
            </div>
            
            <div className="p-6 bg-gray-100 overflow-auto max-h-[80vh] flex justify-center">
              <div 
                ref={documentRef} 
                className="bg-white p-4 text-sm w-full" 
                style={{ 
                  maxWidth: '160mm', // Safe width for B5
                  WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' 
                }}
              >
                <div className="flex justify-between border-b-2 border-gray-800 pb-3 mb-4">
                  <div>
                    <h1 className="text-lg font-bold text-gray-900 uppercase">Kyenjojo Daycare Nursery and Primary School</h1>
                    <p className="text-xs text-gray-600">P.O. Box XXX, Kyenjojo | Tel: 0783763036</p>
                  </div>
                  <img src={logoPath || "/logo.png"} alt="School logo" className="h-14 w-auto" crossOrigin="anonymous" />
                </div>

                <div className="flex justify-between mb-4">
                  <div className="flex gap-3">
                    {invoice.learner.photoUrl && (
                      <img src={invoice.learner.photoUrl} alt="Learner" className="h-16 w-12 object-cover border rounded" />
                    )}
                    <div>
                      <p className="font-bold text-gray-700 text-xs">Billed To: <span className="font-normal text-gray-900">{invoice.learner.firstName} {invoice.learner.lastName}</span></p>
                      <p className="font-bold text-gray-700 text-xs">Class: <span className="font-normal text-gray-900">{invoice.learner.classLevel}</span></p>
                      <p className="font-bold text-gray-700 text-xs">Adm No: <span className="font-normal text-gray-900">{invoice.learner.admissionNo}</span></p>
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-bold text-gray-700">Invoice Date: <span className="font-normal text-gray-900">{new Date(invoice.createdAt).toLocaleDateString()}</span></p>
                    <p className="font-bold text-gray-700">Status: <span className={invoice.balance <= 0 ? "text-green-600" : "text-red-600"}>{invoice.balance <= 0 ? "PAID" : "OWING"}</span></p>
                  </div>
                </div>

                <table className="w-full border-collapse border border-gray-300 mb-4 text-xs">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border p-2 text-left">Description</th>
                      <th className="border p-2 text-right">Amount (UGX)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border p-2">School Fees for {invoice.term}</td>
                      <td className="border p-2 text-right font-bold">{invoice.amount.toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="flex justify-between items-end mt-8">
                  <div className="text-xs">
                    <p className="text-gray-600">Balance Due:</p>
                    <p className="font-bold text-sm text-red-600">{invoice.balance.toLocaleString()} UGX</p>
                  </div>
                  <div className="text-center">
                    <div className="w-32 border-t border-gray-400 mb-1"></div>
                    <p className="text-[10px] font-bold text-gray-700">Bursar Signature</p>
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