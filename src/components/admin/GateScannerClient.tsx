"use client";
import { useRef, useState } from "react";
import QRScanner from "./QRScanner";
import { scanGateAction, type GateState } from "@/app/admin/gate/actions";

function ManualEntryForm({ onScanResult }: { onScanResult: (state: GateState) => void }) {
  const [scanType, setScanType] = useState("ARRIVAL");
  const formRef = useRef<HTMLFormElement>(null);
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = await scanGateAction({ error: null, success: false, message: null }, formData);
    onScanResult(result);
    if (result.success) formRef.current?.reset();
  };
  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-2 rounded bg-gray-50 p-2">
        <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded border p-3"><input type="radio" name="type" value="ARRIVAL" checked={scanType === "ARRIVAL"} onChange={() => setScanType("ARRIVAL")} /><span className="font-semibold">Arrival</span></label>
        <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded border p-3"><input type="radio" name="type" value="DEPARTURE" checked={scanType === "DEPARTURE"} onChange={() => setScanType("DEPARTURE")} /><span className="font-semibold text-red-600">Departure</span></label>
      </div>
      <div><label className="mb-1 block text-sm font-medium text-gray-700">Admission number</label><input name="token" placeholder="e.g. KDC-001" required autoComplete="off" className="w-full rounded border-2 border-primary px-4 py-3 font-mono text-lg" /></div>
      {scanType === "DEPARTURE" && <div className="grid gap-3 sm:grid-cols-2"><div><label className="mb-1 block text-xs font-semibold text-red-900">Authorized collector name</label><input name="collectorName" required className="w-full rounded border px-3 py-2 text-sm" placeholder="Collector full name" /></div><div><label className="mb-1 block text-xs font-semibold text-gray-700">Vehicle plate (optional)</label><input name="vehiclePlate" className="w-full rounded border px-3 py-2 text-sm" placeholder="Vehicle plate" /></div></div>}
      <button type="submit" className="w-full rounded bg-primary px-4 py-3 text-lg font-bold text-white">Record {scanType === "ARRIVAL" ? "arrival" : "departure"}</button>
    </form>
  );
}

export default function GateScannerClient() {
  const [scanState, setScanState] = useState<GateState>({ error: null, success: false, message: null });
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [showCameraScanner, setShowCameraScanner] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanType, setScanType] = useState("ARRIVAL");
  const [collectorName, setCollectorName] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");

  const openCamera = () => {
    setCameraError(null);
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access needs HTTPS and a supported browser. You can enter the admission number instead.");
      setShowCameraScanner(false);
      return;
    }
    setShowManualEntry(false);
    setShowCameraScanner(true);
  };

  const handleCameraScan = async (decodedText: string) => {
    setShowCameraScanner(false);
    const formData = new FormData();
    formData.append("token", decodedText);
    formData.append("type", scanType);
    formData.append("collectorName", collectorName);
    formData.append("vehiclePlate", vehiclePlate);
    const result = await scanGateAction({ error: null, success: false, message: null }, formData);
    setScanState(result);
    if (result.success) setCameraError(null);
  };

  const switchToManual = () => {
    setShowCameraScanner(false);
    setShowManualEntry(true);
    setCameraError(null);
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow sm:p-6">
      <div className="mb-4 grid grid-cols-2 gap-2">
        <label className="flex items-center gap-2 rounded border p-3 text-sm font-semibold"><input type="radio" checked={scanType === "ARRIVAL"} onChange={() => setScanType("ARRIVAL")} />Arrival</label>
        <label className="flex items-center gap-2 rounded border p-3 text-sm font-semibold text-red-700"><input type="radio" checked={scanType === "DEPARTURE"} onChange={() => setScanType("DEPARTURE")} />Departure</label>
      </div>
      {scanType === "DEPARTURE" && <div className="mb-4 grid gap-3 sm:grid-cols-2"><input aria-label="Authorized collector name" value={collectorName} onChange={(event) => setCollectorName(event.target.value)} placeholder="Authorized collector name" className="rounded border p-2 text-sm" /><input aria-label="Vehicle plate" value={vehiclePlate} onChange={(event) => setVehiclePlate(event.target.value)} placeholder="Vehicle plate (optional)" className="rounded border p-2 text-sm" /></div>}

      <div className="mb-4 flex gap-2">
        <button type="button" onClick={openCamera} className={`flex-1 rounded-md py-2 text-sm font-semibold ${!showManualEntry ? "bg-primary text-white" : "bg-gray-100 text-gray-600"}`}>Camera</button>
        <button type="button" onClick={switchToManual} className={`flex-1 rounded-md py-2 text-sm font-semibold ${showManualEntry ? "bg-primary text-white" : "bg-gray-100 text-gray-600"}`}>Manual entry</button>
      </div>

      {showCameraScanner && !showManualEntry && (
        <div className="space-y-2">
          <p className="text-center text-sm text-gray-600">Camera starts automatically. Allow camera access if your browser asks.</p>
          <QRScanner onScan={handleCameraScan} onClose={() => { setShowCameraScanner(false); setCameraError("Camera scanner closed. You can retry or enter the admission number manually."); }} />
        </div>
      )}
      {!showCameraScanner && !showManualEntry && (
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 text-center">
          <p className="text-sm text-gray-700">{cameraError || "Camera scanner is paused."}</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={openCamera} className="flex-1 rounded bg-primary px-3 py-2 text-sm font-semibold text-white">Retry camera</button>
            <button type="button" onClick={switchToManual} className="flex-1 rounded border bg-white px-3 py-2 text-sm font-semibold">Manual entry</button>
          </div>
        </div>
      )}
      {showManualEntry && <ManualEntryForm onScanResult={setScanState} />}
      {scanState.error && <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{scanState.error}</div>}
      {scanState.message && <div role="status" className={`mt-4 rounded-lg border p-3 text-sm font-bold ${scanState.success ? "border-green-200 bg-green-50 text-green-700" : "border-amber-200 bg-amber-50 text-amber-800"}`}>{scanState.message}</div>}
    </div>
  );
}
