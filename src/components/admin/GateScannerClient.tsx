"use client";

import { useRef, useState } from "react";
import QRScanner from "./QRScanner";
import { scanGateAction, type GateState } from "@/app/admin/gate/actions";

export default function GateScannerClient() {
  const [scanState, setScanState] = useState<GateState>({ error: null, success: false, message: null });
  const [mode, setMode] = useState<"CAMERA" | "MANUAL">("CAMERA");
  const [scanType, setScanType] = useState<"ARRIVAL" | "DEPARTURE">("ARRIVAL");
  const [collectorName, setCollectorName] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");
  const [cameraHelpOpen, setCameraHelpOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const submitScan = async (code: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setScanState({ error: null, success: false, message: null });
    const data = new FormData();
    data.set("token", code.trim());
    data.set("type", scanType);
    data.set("collectorName", collectorName.trim());
    data.set("vehiclePlate", vehiclePlate.trim());
    try {
      const result = await scanGateAction({ error: null, success: false, message: null }, data);
      setScanState(result);
      if (result.success) {
        setAdmissionNo("");
        setCollectorName("");
        setVehiclePlate("");
      }
    } catch {
      setScanState({ error: "Could not check this learner. Please try again.", success: false, message: null });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const openCamera = () => {
    setCameraError(null);
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is unavailable in this browser. Enter the Admission Number instead.");
      setMode("MANUAL");
      return;
    }
    setMode("CAMERA");
  };

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Step 1 · Choose action</p>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Gate action">
          <button type="button" onClick={() => setScanType("ARRIVAL")} aria-pressed={scanType === "ARRIVAL"} className={`rounded-lg border px-3 py-3 text-sm font-semibold transition ${scanType === "ARRIVAL" ? "border-blue-700 bg-blue-50 text-blue-800 ring-1 ring-blue-700" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}>Arrival</button>
          <button type="button" onClick={() => setScanType("DEPARTURE")} aria-pressed={scanType === "DEPARTURE"} className={`rounded-lg border px-3 py-3 text-sm font-semibold transition ${scanType === "DEPARTURE" ? "border-blue-700 bg-blue-50 text-blue-800 ring-1 ring-blue-700" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}>Departure</button>
        </div>
      </div>

      {scanType === "DEPARTURE" && (
        <div className="mt-4 rounded-lg bg-amber-50 p-3">
          <p className="mb-2 text-sm font-semibold text-amber-900">Authorised collection check</p>
          <label className="mb-1 block text-xs font-medium text-gray-700">Collector’s full name</label>
          <input value={collectorName} onChange={e => setCollectorName(e.target.value)} autoComplete="off" placeholder="Enter authorised collector name" className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
          <label className="mb-1 mt-3 block text-xs font-medium text-gray-700">Vehicle plate (optional)</label>
          <input value={vehiclePlate} onChange={e => setVehiclePlate(e.target.value)} autoComplete="off" placeholder="Vehicle plate" className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Step 2 · Identify learner</p>
        <button type="button" onClick={() => setCameraHelpOpen(v => !v)} className="text-xs font-semibold text-blue-700 underline underline-offset-2">{cameraHelpOpen ? "Hide camera help" : "Camera permission help"}</button>
      </div>
      {cameraHelpOpen && (
        <div className="mt-2 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-950">
          <p className="font-semibold">Allow camera access</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5">
            <li>Select the site information/lock icon beside the website address.</li>
            <li>Open Site permissions or Permissions, then set Camera to Allow.</li>
            <li>Refresh this page and choose Scan with camera again.</li>
          </ol>
          <p className="mt-2 text-xs text-blue-800">The browser controls this permission; this page cannot change it for you.</p>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-gray-100 p-1">
        <button type="button" onClick={openCamera} aria-pressed={mode === "CAMERA"} className={`rounded-md px-3 py-2.5 text-sm font-semibold ${mode === "CAMERA" ? "bg-white text-blue-800 shadow-sm" : "text-gray-600"}`}>Scan with camera</button>
        <button type="button" onClick={() => setMode("MANUAL")} aria-pressed={mode === "MANUAL"} className={`rounded-md px-3 py-2.5 text-sm font-semibold ${mode === "MANUAL" ? "bg-white text-blue-800 shadow-sm" : "text-gray-600"}`}>Enter ID</button>
      </div>

      {mode === "CAMERA" ? (
        <div className="mt-3">
          {cameraError && <p role="alert" className="mb-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{cameraError}</p>}
          <p className="mb-2 text-center text-sm text-gray-600">Point the camera at the learner’s Admission Number QR code.</p>
          <QRScanner onScan={submitScan} onClose={() => setMode("MANUAL")} feedback={scanState} busy={busy} />
        </div>
      ) : (
        <form className="mt-3 space-y-3" onSubmit={e => { e.preventDefault(); void submitScan(admissionNo); }}>
          <label className="block text-sm font-medium text-gray-700" htmlFor="gate-admission-number">Learner Admission Number</label>
          <input id="gate-admission-number" value={admissionNo} onChange={e => setAdmissionNo(e.target.value.toUpperCase())} placeholder="e.g. KDC-001" required autoComplete="off" className="w-full rounded-lg border border-gray-300 px-4 py-3 font-mono text-base tracking-wide outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
          <button type="submit" disabled={busy || (scanType === "DEPARTURE" && !collectorName.trim())} className="w-full rounded-lg bg-blue-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Recording…" : `Record ${scanType === "ARRIVAL" ? "arrival" : "departure"}`}</button>
        </form>
      )}

      {mode === "MANUAL" && scanState.error && <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">{scanState.error}</div>}
      {mode === "MANUAL" && scanState.message && <div role={scanState.success ? "status" : "alert"} className={`mt-4 rounded-lg border px-3 py-2.5 text-sm font-medium ${scanState.success ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800"}`}>{scanState.message}</div>}
    </section>
  );
}
