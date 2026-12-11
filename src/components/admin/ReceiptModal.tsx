"use client";

import { useState, useRef } from "react";

export default function ReceiptModal({ paymentId, buttonText = "Print Receipt", buttonStyle = "primary" }: { paymentId: string, buttonText?: string, buttonStyle?: "primary" | "icon" }) {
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
    const html2pdf = (await import("html2pdf.js")).default;
    const opt = {
      margin: 5,
      filename: `Receipt_${paymentData?.receiptNo || 'Download'}.pdf`,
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
        <button onClick={fetchPayment} className="rounded-md bg-blue-50 text-blue-600 px-2.5 py-1.5 text-xs font-bold hover:bg-blue-100 transition">Receipt</button>
      ) : (
        <button onClick={fetchPayment} className="bg-gray-900 text-white px-4 py-2 rounded text-sm font-bold hover:bg-black transition">{buttonText}</button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/70 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="font-bold text-gray-800">Receipt Preview (B5)</h3>
              <div className="flex gap-2">
                <button onClick={() => setIsOpen(false)} className="px-3 py-1 text-sm font-semibold text-gray-500 hover:bg-gray-100 rounded">Close</button>
                <button onClick={handleDownload} disabled={loading} className="bg-primary text-white px-4 py-1.5 rounded text-sm font-bold hover:bg-primary-dark">Download PDF</button>
              </div>
            </div>
            
            <div className="p-6 bg-gray-100 overflow-auto max-h-[80vh]">
              {loading ? (
                <p className="text-center text-gray-500">Loading receipt...</p>
              ) : paymentData ? (
                <div 
                  ref={documentRef} 
                  className="bg-white p-8 shadow-sm text-sm mx-auto" 
                  style={{ 
                    width: '176mm', height: '250mm', // B5 Dimensions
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
                      {paymentData.photoUrl && (
                        <img src={paymentData.photoUrl} alt="Learner" className="h-20 w-16 object-cover border rounded" />
                      )}
                      <div>
                        <p className="font-bold text-gray-700">Received from: <span className="font-normal text-gray-900">{paymentData.learnerName}</span></p>
                        <p className="font-bold text-gray-700">Class: <span className="font-normal text-gray-900">{paymentData.classLevel}</span></p>
                        <p className="font-bold text-gray-700">Adm No: <span className="font-normal text-gray-900">{paymentData.admissionNo}</span></p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-gray-700">Receipt No: <span className="font-mono text-gray-900">{paymentData.receiptNo}</span></p>
                      <p className="font-bold text-gray-700">Date: <span className="font-normal text-gray-900">{paymentData.date}</span></p>
                      <p className="font-bold text-gray-700">Method: <span className="font-normal text-gray-900">{paymentData.method}</span></p>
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
                        <td className="border p-3">Payment for {paymentData.term}</td>
                        <td className="border p-3 text-right font-bold text-green-700">{paymentData.amount.toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="flex justify-between items-end mt-12">
                    <div className="text-sm">
                      <p className="text-gray-600">Remaining Balance:</p>
                      <p className="font-bold text-lg text-red-600">{paymentData.balance.toLocaleString()} UGX</p>
                      <p className="mt-4 text-xs text-gray-500 italic">Thank you for your payment.</p>
                    </div>
                    <div className="text-center">
                      <div className="w-48 border-t border-gray-400 mb-1"></div>
                      <p className="text-xs font-bold text-gray-700">Bursar Signature</p>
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