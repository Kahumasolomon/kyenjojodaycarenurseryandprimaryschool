"use client";

import { useState, useRef } from "react";

export default function InvoiceModal({ invoice, buttonStyle = "icon" }: { invoice: any, buttonStyle?: "icon" | "primary" }) {
  const [isOpen, setIsOpen] = useState(false);
  const documentRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!documentRef.current) return;
    const html2pdf = (await import("html2pdf.js")).default;
    const opt = {
      margin: 5,
      filename: `Invoice_${invoice.learner.firstName}_${invoice.learner.lastName}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'mm', format: 'b5', orientation: 'portrait' } // B5 PORTRAIT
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
            
            <div className="p-6 bg-gray-100 overflow-auto max-h-[80vh]">
              <div 
                ref={documentRef} 
                className="bg-white p-8 shadow-sm text-sm mx-auto" 
                style={{ 
                  width: '176mm', height: '250mm', 
                  WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' 
                }}
              >
                <div className="flex justify-between border-b-2 border-gray-800 pb-3 mb-6">
                  <div>
                    <h1 className="text-xl font-bold text-gray-900 uppercase">Kyenjojo Daycare Nursery and Primary School</h1>
                    <p className="text-xs text-gray-600">P.O. Box XXX, Kyenjojo | Tel: 0783763036</p>
                  </div>
                  <img src="/logo.png" alt="Logo" className="h-16 w-auto" />
                </div>

                <div className="flex justify-between mb-6">
                  <div className="flex gap-4">
                    {invoice.learner.photoUrl && (
                      <img src={invoice.learner.photoUrl} alt="Learner" className="h-20 w-16 object-cover border rounded" />
                    )}
                    <div>
                      <p className="font-bold text-gray-700">Billed To: <span className="font-normal text-gray-900">{invoice.learner.firstName} {invoice.learner.lastName}</span></p>
                      <p className="font-bold text-gray-700">Class: <span className="font-normal text-gray-900">{invoice.learner.classLevel}</span></p>
                      <p className="font-bold text-gray-700">Adm No: <span className="font-normal text-gray-900">{invoice.learner.admissionNo}</span></p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-700">Invoice Date: <span className="font-normal text-gray-900">{new Date(invoice.createdAt).toLocaleDateString()}</span></p>
                    <p className="font-bold text-gray-700">Status: <span className={invoice.balance <= 0 ? "text-green-600" : "text-red-600"}>{invoice.balance <= 0 ? "PAID" : "OWING"}</span></p>
                  </div>
                </div>

                <table className="w-full border-collapse border border-gray-300 mb-6">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border p-3 text-left">Description</th>
                      <th className="border p-3 text-right">Amount (UGX)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border p-3">School Fees for {invoice.term}</td>
                      <td className="border p-3 text-right font-bold">{invoice.amount.toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="flex justify-between items-end mt-12">
                  <div className="text-sm">
                    <p className="text-gray-600">Balance Due:</p>
                    <p className="font-bold text-lg text-red-600">{invoice.balance.toLocaleString()} UGX</p>
                  </div>
                  <div className="text-center">
                    <div className="w-48 border-t border-gray-400 mb-1"></div>
                    <p className="text-xs font-bold text-gray-700">Bursar Signature</p>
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