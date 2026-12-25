"use client";

import { useRef, useState } from "react";
import QRScanner from "./QRScanner";
import { scanGateAction, type GateState } from "@/app/admin/gate/actions";

export default function GateScannerClient() {
  const [scanState, setScanState] = useState<GateState>({ error: null, success: false, message: null });
  const [mode, setMode] = useState<"CAMERA" | "MANUAL">("CAMERA");
  const [scanType, setScanType] = useState<"ARRIVAL" | "DEPARTURE">("ARRIVAL");
  const [departureMode, setDepartureMode] = useState<"SELF" | "COLLECTED">("COLLECTED");
  const [collectorName, setCollectorName] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");
  const [cameraHelpOpen, setCameraHelpOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const submitScan = async (code: string) => {
    if (busyRef.current) return;
    if (scanType === "DEPARTURE" && departureMode === "COLLECTED" && !collectorName.trim()) {
      setScanState({ error: "Enter the authorised collector’s name before scanning or recording departure.", success: false, message: null });
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setScanState({ error: null, success: false, message: null });
    const data = new FormData();
    data.set("token", code.trim());
    data.set("type", scanType);
    data.set("departureMode", departureMode);
    data.set("collectorName", departureMode === "COLLECTED" ? collectorName.trim() : "");
    data.set("vehiclePlate", vehiclePlate.trim());
    try {
      const result = await scanGateAction({ error: null, success: false, message: null }, data);
      setScanState(result);
      if (result.success) setAdmissionNo("");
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
      setCameraError("Camera access is unavailable here. Enter the Admission Number instead.");
      setMode("MANUAL");
      return;
    }
    setMode("CAMERA");
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 px-4 py-5 text-white sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">Gate operations</p>
            <h2 className="mt-1 text-xl font-bold sm:text-2xl">Learner check-in & check-out</h2>
            <p className="mt-1 text-sm text-blue-100">Scan the learner’s school QR code.</p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-7 w-7"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8V5a1 1 0 011-1h3m8 0h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M8 12h8m-4-4v8"/></svg>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-3 sm:p-5">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">1. Select gate action</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setScanType("ARRIVAL"); setScanState({error:null,success:false,message:null}); }} aria-pressed={scanType === "ARRIVAL"} className={`flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-base font-bold transition ${scanType === "ARRIVAL" ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-sm" : "border-slate-200 bg-white text-slate-600"}`}>
              <span className="text-lg">↘</span> Arrival
            </button>
            <button type="button" onClick={() => { setScanType("DEPARTURE"); setScanState({error:null,success:false,message:null}); }} aria-pressed={scanType === "DEPARTURE"} className={`flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-base font-bold transition ${scanType === "DEPARTURE" ? "border-amber-500 bg-amber-50 text-amber-900 shadow-sm" : "border-slate-200 bg-white text-slate-600"}`}>
              <span className="text-lg">↗</span> Departure
            </button>
          </div>
        </div>

        {scanType === "DEPARTURE" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 sm:p-4">
            <p className="text-sm font-bold text-amber-950">2. How is the learner going home?</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setDepartureMode("SELF")} aria-pressed={departureMode === "SELF"} className={`min-h-14 rounded-xl border-2 px-2 py-3 text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${departureMode === "SELF" ? "border-blue-700 bg-white text-blue-900 shadow-sm" : "border-amber-200 bg-white/60 text-amber-900"}`}>
                Going home alone
              </button>
              <button type="button" onClick={() => setDepartureMode("COLLECTED")} aria-pressed={departureMode === "COLLECTED"} className={`min-h-14 rounded-xl border-2 px-2 py-3 text-sm font-bold transition ${departureMode === "COLLECTED" ? "border-blue-700 bg-white text-blue-900 shadow-sm" : "border-amber-200 bg-white/60 text-amber-900"}`}>
                Being collected
              </button>
            </div>
            {departureMode === "SELF" ? (
              <p className="mt-3 text-xs leading-relaxed text-amber-900">Only learners approved by Admin can use self-departure. If approval is not on the learner’s record, the scan will be rejected.</p>
            ) : (
              <div className="mt-3 space-y-3">
                <div>
                  <label htmlFor="gate-collector" className="mb-1 block text-xs font-semibold text-slate-700">Authorised collector’s full name</label>
                  <input id="gate-collector" value={collectorName} onChange={e => setCollectorName(e.target.value)} autoComplete="off" placeholder="Enter registered collector name" className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
                </div>
                <div>
                  <label htmlFor="gate-vehicle" className="mb-1 block text-xs font-semibold text-slate-700">Vehicle plate <span className="font-normal text-slate-500">(optional)</span></label>
                  <input id="gate-vehicle" value={vehiclePlate} onChange={e => setVehiclePlate(e.target.value)} autoComplete="off" placeholder="Vehicle plate" className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
                </div>
              </div>
            )}
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{scanType === "ARRIVAL" ? "2" : "3"}. Identify learner</p>
            <button type="button" onClick={() => setCameraHelpOpen(v => !v)} className="inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold text-blue-700 underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-blue-500">{cameraHelpOpen ? "Hide help" : "Camera help"}</button>
          </div>
          {cameraHelpOpen && (
            <div className="mb-3 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-950">
              <p className="font-semibold">Allow camera access</p>
              <ol className="mt-1 list-decimal space-y-1 pl-5">
                <li>Open the site information icon beside the website address.</li>
                <li>Set Camera permission to Allow.</li>
                <li>Refresh this page and reopen the scanner.</li>
              </ol>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button type="button" onClick={openCamera} aria-pressed={mode === "CAMERA"} className={`min-h-11 rounded-lg px-3 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 ${mode === "CAMERA" ? "bg-white text-blue-900 shadow-sm" : "text-slate-600"}`}>Use camera</button>
            <button type="button" onClick={() => setMode("MANUAL")} aria-pressed={mode === "MANUAL"} className={`min-h-11 rounded-lg px-3 py-2 text-sm font-bold ${mode === "MANUAL" ? "bg-white text-blue-900 shadow-sm" : "text-slate-600"}`}>Enter ID</button>
          </div>
          {cameraError && <p role="alert" className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{cameraError}</p>}
          {mode === "CAMERA" ? (
            <div className="mt-3">
              <p className="mb-2 text-center text-sm text-slate-600">Hold the learner’s QR code in front of the camera.</p>
              <QRScanner onScan={submitScan} onClose={() => setMode("MANUAL")} feedback={scanState} busy={busy} />
              {(scanState.error || scanState.message) && (
                <div role={scanState.success ? "status" : "alert"} className={`mt-3 rounded-xl border px-4 py-3 text-sm font-semibold ${scanState.success ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900"}`}>
                  {scanState.error || scanState.message}
                </div>
              )}
            </div>
          ) : (
            <form className="mt-3 space-y-3" onSubmit={e => { e.preventDefault(); void submitScan(admissionNo); }}>
              <label className="block text-sm font-semibold text-slate-700" htmlFor="gate-admission-number">Learner Admission Number</label>
              <input id="gate-admission-number" value={admissionNo} onChange={e => setAdmissionNo(e.target.value.toUpperCase())} placeholder="e.g. KDC-001" required autoComplete="off" className="min-h-14 w-full rounded-xl border border-slate-300 px-4 py-3 font-mono text-lg tracking-wide outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
              <button type="submit" disabled={busy || (scanType === "DEPARTURE" && departureMode === "COLLECTED" && !collectorName.trim())} className="min-h-14 w-full rounded-xl bg-blue-900 px-4 py-3 text-base font-bold text-white transition hover:bg-blue-950 disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Checking…" : `Record ${scanType.toLowerCase()}`}</button>
            </form>
          )}
        </div>

        {mode === "MANUAL" && (scanState.error || scanState.message) && (
          <div role={scanState.success ? "status" : "alert"} className={`rounded-xl border p-3 text-sm font-semibold ${scanState.success ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900"}`}>
            {scanState.error || scanState.message}
          </div>
        )}
        <p className="text-center text-[11px] leading-relaxed text-slate-500">Gate records are separate from classroom and lesson attendance.</p>
      </div>
    </section>
  );
}
