"use client";

import { useFormState } from "react-dom";
import { useEffect, useRef } from "react";
import { scanGateAction, type GateState } from "@/app/admin/gate/actions";

const initial: GateState = { error: null, success: false, message: null };

export default function GateScannerForm() {
  const [state, formAction] = useFormState(scanGateAction, initial);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus the input so scanners work immediately
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Clear form on success so next scan is ready
  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
      inputRef.current?.focus();
    }
  }, [state?.success]);

  return (
    <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
      <form ref={formRef} action={formAction} className="space-y-4">
        
        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="type" value="ARRIVAL" defaultChecked className="text-primary focus:ring-primary" />
            <span className="font-semibold">Mark Arrival</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="type" value="DEPARTURE" className="text-red-500 focus:ring-red-500" />
            <span className="font-semibold text-red-600">Mark Departure</span>
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Scan QR Code or Enter Admission No</label>
          <input 
            ref={inputRef}
            name="token" 
            placeholder="Waiting for scanner..." 
            required 
            autoComplete="off"
            className="w-full rounded border-2 border-primary px-4 py-3 text-lg font-mono focus:outline-none focus:ring-2 focus:ring-accent" 
          />
        </div>

        {state?.error && <p className="text-sm text-red-600 font-bold bg-red-50 p-2 rounded">{state.error}</p>}
        {state?.message && <p className="text-sm text-green-700 font-bold bg-green-50 p-2 rounded">{state.message}</p>}

        <button type="submit" className="w-full rounded bg-primary px-4 py-3 text-lg font-bold text-white hover:bg-primary-dark transition">
          Process Scan
        </button>
      </form>
    </div>
  );
}