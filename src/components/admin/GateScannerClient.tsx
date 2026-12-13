"use client";

import { useState, useRef, useCallback } from "react";
import { QRScanner } from "qr-lens";
import { scanGateAction, type GateState } from "@/app/admin/gate/actions";

// This component is for the manual entry form
function ManualEntryForm({ onScanResult }: { onScanResult: (state: GateState) => void }) {
  const [scanType, setScanType] = useState("ARRIVAL");
  const formRef = useRef<HTMLFormElement>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    
    // We call the server action directly here
    const result = await scanGateAction({ error: null, success: false, message: null }, formData);
    onScanResult(result);

    if (result.success) {
      formRef.current?.reset();
    }
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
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
        <label className="block text-sm font-medium text-gray-700 mb-1">Enter Admission No</label>
        <input 
          name="token" 
          placeholder="e.g. KDC-001" 
          required 
          autoComplete="off"
          className="w-full rounded border-2 border-primary px-4 py-3 text-lg font-mono focus:outline-none focus:ring-2 focus:ring-accent" 
        />
      </div>
      
      {scanType === "DEPARTURE" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-red-900">Authorized Collector Name</label>
            <input name="collectorName" required className="w-full rounded border px-3 py-2 text-sm" placeholder="Collector full name" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Vehicle Plate (Optional)</label>
            <input name="vehiclePlate" className="w-full rounded border px-3 py-2 text-sm" placeholder="Vehicle plate" />
          </div>
        </div>
      )}

      <button type="submit" className="w-full rounded bg-primary px-4 py-3 text-lg font-bold text-white hover:bg-primary-dark transition">
        Process Scan
      </button>
    </form>
  );
}

export default function GateScannerClient() {
  const [scanState, setScanState] = useState<GateState>({ error: null, success: false, message: null });
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [scanType, setScanType] = useState("ARRIVAL");
  const [collectorName, setCollectorName] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");

  const handleScanResult = (result: GateState) => {
    setScanState(result);
  };

  const handleCameraScan = async (decodedText: string) => {
    // When the camera scans a QR code, we create a new FormData and submit it
    const formData = new FormData();
    formData.append("token", decodedText);
    formData.append("type", scanType);
    formData.append("collectorName", collectorName);
    formData.append("vehiclePlate", vehiclePlate);
    
    const result = await scanGateAction({ error: null, success: false, message: null }, formData);
    handleScanResult(result);
  };

  return (
    <div className="bg-white p-4 sm:p-6 rounded-lg shadow border border-gray-200">
      
      <div className="mb-4 grid grid-cols-2 gap-3">
        <label className="flex items-center gap-2 rounded border p-3 text-sm font-semibold">
          <input type="radio" checked={scanType === "ARRIVAL"} onChange={() => setScanType("ARRIVAL")} />
          Arrival
        </label>
        <label className="flex items-center gap-2 rounded border p-3 text-sm font-semibold text-red-700">
          <input type="radio" checked={scanType === "DEPARTURE"} onChange={() => setScanType("DEPARTURE")} />
          Departure
        </label>
      </div>
      {scanType === "DEPARTURE" && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <input value={collectorName} onChange={(event) => setCollectorName(event.target.value)} placeholder="Authorized collector name" className="rounded border p-2 text-sm" />
          <input value={vehiclePlate} onChange={(event) => setVehiclePlate(event.target.value)} placeholder="Vehicle plate (optional)" className="rounded border p-2 text-sm" />
        </div>
      )}

      {/* Toggle between Camera and Manual Entry */}
      <div className="flex gap-2 mb-4 bg-gray-100 p-1 rounded-lg">
        <button 
          onClick={() => setShowManualEntry(false)}
          className={`flex-1 py-2 text-sm font-semibold rounded-md transition ${!showManualEntry ? 'bg-white shadow-sm text-primary' : 'text-gray-500'}`}
        >
          📷 Camera Scanner
        </button>
        <button 
          onClick={() => setShowManualEntry(true)}
          className={`flex-1 py-2 text-sm font-semibold rounded-md transition ${showManualEntry ? 'bg-white shadow-sm text-primary' : 'text-gray-500'}`}
        >
          ⌨️ Manual Entry
        </button>
      </div>

      {/* The Scanner UI */}
      {!showManualEntry && (
        <div className="mb-4">
          <QRScanner 
            onScan={handleCameraScan}
            width={400}
            height={400}
            facingMode="environment" // Use the rear camera
            className="rounded-lg overflow-hidden border-4 border-gray-200"
          />
        </div>
      )}

      {/* The Manual Entry Form */}
      {showManualEntry && (
        <ManualEntryForm onScanResult={handleScanResult} />
      )}

      {/* Display the results (Success or Error) */}
      {scanState.error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm font-bold animate-pulse">
          {scanState.error}
        </div>
      )}
      {scanState.message && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm font-bold">
          {scanState.message}
        </div>
      )}
    </div>
  );
}