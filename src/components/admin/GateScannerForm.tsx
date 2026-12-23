"use client";

import { useFormState } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { scanGateAction, type GateState } from "@/app/admin/gate/actions";
import QRScanner from "./QRScanner";

const initial: GateState = { error: null, success: false, message: null };

export default function GateScannerForm() {
  const [state, formAction] = useFormState(scanGateAction, initial);
  const [scanType, setScanType] = useState("ARRIVAL");
  const [showScanner, setShowScanner] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
      setScanType("ARRIVAL");
      inputRef.current?.focus();
    }
  }, [state?.success]);

  const handleScan = (data: string) => {
    if (inputRef.current) {
      inputRef.current.value = data;
    }
    formRef.current?.requestSubmit();
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow border border-gray-200 relative">
      {showScanner && (
        <QRScanner onScan={handleScan} onClose={() => setShowScanner(false)} feedback={state} busy={false} />
      )}

      <form ref={formRef} action={formAction} className="space-y-4">
        
        <div className="flex gap-4 p-2 bg-gray-50 rounded">
          <label className="flex-1 flex items-center justify-center gap-2 cursor-pointer p-3 border rounded hover:bg-gray-100 transition">
            <input type="radio" name="type" value="ARRIVAL" checked={scanType === "ARRIVAL"} onChange={() => setScanType("ARRIVAL")} className="text-primary" />
            <span className="font-semibold">Mark Arrival</span>
          </label>
          <label className="flex-1 flex items-center justify-center gap-2 cursor-pointer p-3 border rounded hover:bg-gray-100 transition">
            <input type="radio" name="type" value="DEPARTURE" checked={scanType === "DEPARTURE"} onChange={() => setScanType("DEPARTURE")} className="text-red-500" />
            <span className="font-semibold text-red-600">Mark Departure</span>
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Scan QR Code or Enter Admission No</label>
          <div className="flex gap-2">
            <input 
              ref={inputRef}
              name="token" 
              placeholder="Waiting for scanner..." 
              required 
              autoComplete="off"
              className="flex-1 rounded border-2 border-primary px-4 py-3 text-lg font-mono focus:outline-none focus:ring-2 focus:ring-accent" 
            />
            <button 
              type="button"
              onClick={() => setShowScanner(true)}
              className="bg-gray-900 text-white px-4 py-3 rounded-lg font-bold hover:bg-black transition flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              Scan
            </button>
          </div>
        </div>

        {scanType === "DEPARTURE" && (
          <div className="p-4 bg-red-50 border border-red-200 rounded space-y-3">
            <p className="text-sm font-bold text-red-800">Departure Verification Required</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-red-900 mb-1">Collector Name (Must be authorized)</label>
                <input name="collectorName" required className="w-full rounded border px-3 py-2 text-sm" placeholder="e.g. Mary Nakato" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-red-900 mb-1">Vehicle / Motorcycle Plate (Optional)</label>
                <input name="vehiclePlate" className="w-full rounded border px-3 py-2 text-sm" placeholder="e.g. UAX 123B" />
              </div>
            </div>
          </div>
        )}

        {state?.error && <p className="text-sm text-red-600 font-bold bg-red-50 p-2 rounded">{state.error}</p>}
        {state?.message && <p className="text-sm text-green-700 font-bold bg-green-50 p-2 rounded">{state.message}</p>}

        <button type="submit" className="w-full rounded bg-primary px-4 py-3 text-lg font-bold text-white hover:bg-primary-dark transition">
          Process Scan
        </button>
      </form>
    </div>
  );
}