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
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
      <div className="flex gap-4 rounded bg-gray-50 p-2">
        <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded border p-3"><input type="radio" name="type" value="ARRIVAL" checked={scanType === "ARRIVAL"} onChange={() => setScanType("ARRIVAL")} /><span className="font-semibold">Mark Arrival</span></label>
        <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded border p-3"><input type="radio" name="type" value="DEPARTURE" checked={scanType === "DEPARTURE"} onChange={() => setScanType("DEPARTURE")} /><span className="font-semibold text-red-600">Mark Departure</span></label>
      </div>
      <div><label className="mb-1 block text-sm font-medium text-gray-700">Enter Admission No</label><input name="token" placeholder="e.g. KDC-001" required autoComplete="off" className="w-full rounded border-2 border-primary px-4 py-3 font-mono text-lg" /></div>
      {scanType === "DEPARTURE" && <div className="grid gap-3 sm:grid-cols-2"><div><label className="mb-1 block text-xs font-semibold text-red-900">Authorized Collector Name</label><input name="collectorName" required className="w-full rounded border px-3 py-2 text-sm" placeholder="Collector full name" /></div><div><label className="mb-1 block text-xs font-semibold text-gray-700">Vehicle Plate (Optional)</label><input name="vehiclePlate" className="w-full rounded border px-3 py-2 text-sm" placeholder="Vehicle plate" /></div></div>}
      <button type="submit" className="w-full rounded bg-primary px-4 py-3 text-lg font-bold text-white">Process Scan</button>
    </form>
  );
}

export default function GateScannerClient() {
  const [scanState, setScanState] = useState<GateState>({ error: null, success: false, message: null });
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [showCameraScanner, setShowCameraScanner] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanType, setScanType] = useState("ARRIVAL");
  const [collectorName, setCollectorName] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const handleScanResult = (result: GateState) => setScanState(result);

  // Call getUserMedia from the Scan button click so the browser can show its
  // native permission prompt before the QR scanner starts requesting video.
  const requestCameraAndOpen = async () => {
    setCameraError(null);
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access requires a secure HTTPS connection and a supported browser. You can still enter the admission number manually.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      stream.getTracks().forEach((track) => track.stop());
      setShowCameraScanner(true);
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setCameraError("Camera permission was not granted. Allow camera access in the browser prompt, then tap Scan again. If this site was blocked earlier, change its Camera permission in browser settings.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setCameraError("No camera was found on this device. Please use manual admission-number entry.");
      } else if (name === "NotReadableError" || name === "TrackStartError") {
        setCameraError("The camera is being used by another app or cannot start. Close other camera apps and try again.");
      } else {
        setCameraError("The camera could not be opened. Check browser camera support and try again, or use manual entry.");
      }
    }
  };

  const handleCameraScan = async (decodedText: string) => {
    setShowCameraScanner(false);
    const formData = new FormData();
    formData.append("token", decodedText);
    formData.append("type", scanType);
    formData.append("collectorName", collectorName);
    formData.append("vehiclePlate", vehiclePlate);
    const result = await scanGateAction({ error: null, success: false, message: null }, formData);
    handleScanResult(result);
  };

  const switchToManual = () => { setShowCameraScanner(false); setShowManualEntry(true); setCameraError(null); };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow sm:p-6">
      <div className="mb-4 grid grid-cols-2 gap-3">
        <label className="flex items-center gap-2 rounded border p-3 text-sm font-semibold"><input type="radio" checked={scanType === "ARRIVAL"} onChange={() => setScanType("ARRIVAL")} />Arrival</label>
        <label className="flex items-center gap-2 rounded border p-3 text-sm font-semibold text-red-700"><input type="radio" checked={scanType === "DEPARTURE"} onChange={() => setScanType("DEPARTURE")} />Departure</label>
      </div>
      {scanType === "DEPARTURE" && <div className="mb-4 grid gap-3 sm:grid-cols-2"><input value={collectorName} onChange={(event) => setCollectorName(event.target.value)} placeholder="Authorized collector name" className="rounded border p-2 text-sm" /><input value={vehiclePlate} onChange={(event) => setVehiclePlate(event.target.value)} placeholder="Vehicle plate (optional)" className="rounded border p-2 text-sm" /></div>}
      <div className="mb-4 flex gap-2 rounded-lg bg-gray-100 p-1">
        <button type="button" onClick={() => { setShowManualEntry(false); setCameraError(null); }} className={`flex-1 rounded-md py-2 text-sm font-semibold ${!showManualEntry ? "bg-white text-primary shadow-sm" : "text-gray-500"}`}>Camera Scanner</button>
        <button type="button" onClick={switchToManual} className={`flex-1 rounded-md py-2 text-sm font-semibold ${showManualEntry ? "bg-white text-primary shadow-sm" : "text-gray-500"}`}>Manual Entry</button>
      </div>
      {!showManualEntry && <div className="mb-4">
        {showCameraScanner ? <QRScanner onScan={handleCameraScan} onClose={() => setShowCameraScanner(false)} /> : <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center"><p className="mb-3 text-sm text-gray-600">Tap below when ready. Your browser will ask whether this website may use the camera.</p><button type="button" onClick={requestCameraAndOpen} className="w-full rounded-lg bg-primary px-5 py-3 font-bold text-white hover:bg-primary-dark">Allow Camera &amp; Start Scan</button></div>}
        {cameraError && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{cameraError}</p>}
      </div>}
      {showManualEntry && <ManualEntryForm onScanResult={handleScanResult} />}
      {scanState.error && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{scanState.error}</div>}
      {scanState.message && <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm font-bold text-green-700">{scanState.message}</div>}
    </div>
  );
}
