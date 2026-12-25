"use client";

import { useFormState } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { scanGateAction, type GateState } from "@/app/admin/gate/actions";
import QRScanner from "./QRScanner";

const initial: GateState = { error: null, success: false, message: null };

export default function GateScannerForm() {
  const [state, formAction] = useFormState(scanGateAction, initial);
  const [scanType, setScanType] = useState("ARRIVAL");
  const [departureMode, setDepartureMode] = useState("COLLECTED");
  const [showScanner, setShowScanner] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
      setScanType("ARRIVAL");
      setDepartureMode("COLLECTED");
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
    <div className="relative rounded-xl border border-gray-200 bg-white p-4 shadow sm:p-6">
      {showScanner && (
        <QRScanner onScan={handleScan} onClose={() => setShowScanner(false)} feedback={state} busy={false} />
      )}

      <form ref={formRef} action={formAction} className="space-y-4">
        
        <div className="grid grid-cols-1 gap-2 rounded-xl bg-gray-50 p-2 sm:grid-cols-2">
          <label className="flex min-h-12 items-center justify-center gap-2 rounded-lg border bg-white p-3 text-center transition hover:bg-gray-100 focus-within:ring-2 focus-within:ring-indigo-500">
            <input type="radio" name="type" value="ARRIVAL" checked={scanType === "ARRIVAL"} onChange={() => setScanType("ARRIVAL")} className="text-primary" />
            <span className="font-semibold">Mark Arrival</span>
          </label>
          <label className="flex min-h-12 items-center justify-center gap-2 rounded-lg border bg-white p-3 text-center transition hover:bg-gray-100 focus-within:ring-2 focus-within:ring-indigo-500">
            <input type="radio" name="type" value="DEPARTURE" checked={scanType === "DEPARTURE"} onChange={() => setScanType("DEPARTURE")} className="text-red-500" />
            <span className="font-semibold text-red-600">Mark Departure</span>
          </label>
        </div>

        <div>
          <label htmlFor="gate-admission-token" className="mb-1 block text-sm font-semibold text-gray-700">Scan QR Code or Enter Admission No</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input 
              ref={inputRef}
              id="gate-admission-token"
              name="token" 
              placeholder="Waiting for scanner..." 
              required 
              autoComplete="off"
              className="min-h-12 w-full min-w-0 flex-1 rounded-lg border-2 border-primary px-4 py-3 text-base font-mono focus:outline-none focus:ring-2 focus:ring-accent sm:text-lg" 
            />
            <button 
              type="button"
              onClick={() => setShowScanner(true)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-3 font-bold text-white transition hover:bg-black focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:w-auto"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              Scan
            </button>
          </div>
        </div>

        {scanType === "DEPARTURE" && (
          <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <input type="hidden" name="departureMode" value={departureMode} />
            <fieldset className="space-y-2">
              <legend className="text-sm font-bold text-red-900">How is the learner going home?</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="flex min-h-12 items-center gap-2 rounded-lg border border-red-200 bg-white p-3 text-sm font-semibold text-red-900">
                  <input type="radio" name="departureModeChoice" value="COLLECTED" checked={departureMode === "COLLECTED"} onChange={() => setDepartureMode("COLLECTED")} />
                  Collected by an authorised person
                </label>
                <label className="flex min-h-12 items-center gap-2 rounded-lg border border-red-200 bg-white p-3 text-sm font-semibold text-red-900">
                  <input type="radio" name="departureModeChoice" value="SELF" checked={departureMode === "SELF"} onChange={() => setDepartureMode("SELF")} />
                  Going home alone (if approved)
                </label>
              </div>
            </fieldset>
            {departureMode === "COLLECTED" && (
              <>
                <p className="text-sm font-bold text-red-800">Departure Verification Required</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="gate-collector-name" className="mb-1 block text-xs font-semibold text-red-900">Collector Name (Must be authorized)</label>
                    <input id="gate-collector-name" name="collectorName" required className="min-h-11 w-full rounded-lg border px-3 py-2 text-sm" placeholder="e.g. Mary Nakato" />
                  </div>
                  <div>
                    <label htmlFor="gate-vehicle-plate" className="mb-1 block text-xs font-semibold text-red-900">Vehicle / Motorcycle Plate (Optional)</label>
                    <input id="gate-vehicle-plate" name="vehiclePlate" className="min-h-11 w-full rounded-lg border px-3 py-2 text-sm" placeholder="e.g. UAX 123B" />
                  </div>
                </div>
              </>
            )}
            {departureMode === "SELF" && <p className="text-sm text-red-800">The learner can be recorded as departing alone only if their profile confirms they are approved to go home alone.</p>}
          </div>
        )}

        {state?.error && <p className="text-sm text-red-600 font-bold bg-red-50 p-2 rounded">{state.error}</p>}
        {state?.message && <p className="text-sm text-green-700 font-bold bg-green-50 p-2 rounded">{state.message}</p>}

        <button type="submit" className="min-h-12 w-full rounded-lg bg-primary px-4 py-3 text-lg font-bold text-white transition hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">
          Process Scan
        </button>
      </form>
    </div>
  );
}