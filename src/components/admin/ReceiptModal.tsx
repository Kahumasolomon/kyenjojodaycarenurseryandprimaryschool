"use client";

import { useState, useRef } from "react";

export default function ReceiptModal({ paymentId, buttonText = "Print Receipt", buttonStyle = "primary", logoPath = "/logo.png" }: { paymentId: string, buttonText?: string, buttonStyle?: "primary" | "icon", logoPath?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const documentRef = useRef<HTMLDivElement>(null);

  const fetchPayment = async () => {
    setIsOpen(true);
    setLoading(true);
    try {
      const res = await fetch(`/api/bursar/receipt/${paymentId}`);
      const data = await res.json();
      setPaymentData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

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
      margin:       10, // 10mm margin prevents cut-offs
      filename:     `Receipt_${paymentData?.receiptNo || 'Download'}.pdf`,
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
        <button onClick={fetchPayment} type="button" className="min-h-10 rounded-md bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100">Receipt</button>
      ) : (
        <button onClick={fetchPayment} type="button" className="min-h-11 rounded bg-gray-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-black">{buttonText}</button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/70 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center sm:p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="document-preview-title" className="my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:max-h-[calc(100dvh-2rem)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3 sm:p-4">
              <h3 id="document-preview-title" className="min-w-0 break-words font-bold text-gray-800">Receipt Preview (B5)</h3>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setIsOpen(false)} className="min-h-10 rounded px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100">Close</button>
                <button type="button" onClick={handleDownload} disabled={loading} className="min-h-10 rounded bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-dark disabled:opacity-50">Download PDF</button>
              </div>
            </div>
            
            <div className="flex-1 overflow-auto bg-gray-100 p-3 sm:p-6">
              {loading ? (
                <p className="text-center text-gray-500">Loading receipt...</p>
              ) : paymentData ? (
                <div 
                  ref={documentRef} 
                  className="mx-auto w-full bg-white p-3 text-sm sm:p-4" 
                  style={{ 
                    maxWidth: '160mm', // Safe width for B5
                    WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' 
                  }}
                >
                  <div className="flex justify-between border-b-2 border-gray-800 pb-3 mb-4">
                    <div>
                      <h1 className="text-lg font-bold text-gray-900 uppercase">{paymentData.schoolName}</h1>
                      <p className="text-xs text-gray-600">{[paymentData.location, paymentData.phone, paymentData.email].filter(Boolean).join(" | ")}</p>
                      {paymentData.motto && <p className="mt-1 text-xs italic text-gray-600">“{paymentData.motto}”</p>}
                    </div>
                    <img src={logoPath || "/logo.png"} alt="School logo" className="h-14 w-auto" crossOrigin="anonymous" />
                  </div>

                  <div className="flex justify-between mb-4">
                    <div className="flex gap-3">
                      {paymentData.photoUrl && (
                        <img src={paymentData.photoUrl} alt="Learner" className="h-16 w-12 object-cover border rounded" />
                      )}
                      <div>
                        <p className="font-bold text-gray-700 text-xs">Received from: <span className="font-normal text-gray-900">{paymentData.learnerName}</span></p>
                        <p className="font-bold text-gray-700 text-xs">Class: <span className="font-normal text-gray-900">{paymentData.classLevel}</span></p>
                        <p className="font-bold text-gray-700 text-xs">Adm No: <span className="font-normal text-gray-900">{paymentData.admissionNo}</span></p>
                      </div>
                    </div>
                    <div className="text-right text-xs">
                      <p className="font-bold text-gray-700">Receipt No: <span className="font-mono text-gray-900">{paymentData.receiptNo}</span></p>
                      <p className="font-bold text-gray-700">Date: <span className="font-normal text-gray-900">{paymentData.date}</span></p>
                      <p className="font-bold text-gray-700">Method: <span className="font-normal text-gray-900">{paymentData.method}</span></p>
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
                        <td className="border p-2">Payment for {paymentData.term}</td>
                        <td className="border p-2 text-right font-bold text-green-700">{paymentData.amount.toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="flex justify-between items-end mt-8">
                    <div className="text-xs">
                      <p className="text-gray-600">Remaining Balance:</p>
                      <p className="font-bold text-sm text-red-600">{paymentData.balance.toLocaleString()} UGX</p>
                      <p className="mt-2 text-[10px] text-gray-500 italic">Thank you for your payment.</p>
                    </div>
                    <div className="text-center">
                      <div className="w-32 border-t border-gray-400 mb-1"></div>
                      <p className="text-[10px] font-bold text-gray-700">Bursar Signature</p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-center text-red-500">Failed to load receipt data.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}