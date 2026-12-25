"use client";

import { useRef, useState } from "react";
import { Scanner } from "@yudiel/react-qr-scanner";

function cameraErrorMessage(error: unknown): string {
  // @yudiel/react-qr-scanner reports IScannerError objects with a "kind"
  // field. Older code only checked DOMException.name, hiding useful errors.
  const scannerError = error && typeof error === "object"
    ? error as { kind?: string; message?: string; cause?: unknown }
    : null;
  const cause = scannerError?.cause;
  const causeName = cause && typeof cause === "object" && "name" in cause
    ? String((cause as { name?: unknown }).name || "")
    : "";
  const kind = scannerError?.kind || "";

  if (kind === "permission-denied" || causeName === "NotAllowedError" || causeName === "PermissionDeniedError") {
    return "Camera permission is blocked. In the site settings, set Camera to Allow, then try again.";
  }
  if (kind === "no-camera" || causeName === "NotFoundError" || causeName === "DevicesNotFoundError") {
    return "No camera was detected. Check that a webcam is connected and enabled, or use manual Admission Number entry.";
  }
  if (kind === "in-use" || causeName === "NotReadableError" || causeName === "TrackStartError") {
    return "The camera may be in use by another app or browser tab. Close the Windows Camera app and other tabs using the camera, then try again.";
  }
  if (kind === "overconstrained" || causeName === "OverconstrainedError") {
    return "This camera does not support the requested camera setting. Try again using the default camera.";
  }
  if (kind === "insecure-context" || causeName === "SecurityError") {
    return "Camera access requires the secure HTTPS school website. Reopen this page using its https:// address.";
  }
  if (kind === "unsupported" || kind === "type-error") {
    return "This browser could not access the camera. Update the browser or use manual Admission Number entry.";
  }
  if (kind === "aborted" || causeName === "AbortError") {
    return "Camera startup was interrupted. Try opening the scanner again.";
  }

  // Preserve a useful library message rather than replacing every failure
  // with the same misleading permission warning.
  if (scannerError?.message && scannerError.message.trim()) {
    return `Camera error: ${scannerError.message}`;
  }
  return "The camera could not start. Close other apps using the camera and try again, or enter the Admission Number manually.";
}

export default function QRScanner({
  onScan,
  onClose,
  feedback,
  busy
}: {
  onScan: (text: string) => void | Promise<void>,
  onClose: () => void,
  feedback: { error: string | null; success: boolean; message: string | null },
  busy: boolean
}) {
  const [error, setError] = useState<string | null>(null);
  const [showPermissionHelp, setShowPermissionHelp] = useState(false);
  const [scannerKey, setScannerKey] = useState(0);
  const lastScannedValue = useRef<string | null>(null);

  if (typeof window !== "undefined" && !window.isSecureContext) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/90 p-3 sm:p-5">
        <div className="my-auto w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
          <h3 className="text-lg font-bold">Camera requires HTTPS</h3>
          <p className="mt-2 text-sm text-gray-700">Open the school website using its secure HTTPS address before scanning.</p>
          <button type="button" onClick={onClose} className="mt-4 min-h-11 w-full rounded-lg bg-primary px-4 py-3 font-semibold text-white focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2">Close</button>
        </div>
      </div>
    );
  }

  const retryCamera = () => {
    lastScannedValue.current = null;
    setError(null);
    setScannerKey(value => value + 1);
  };

  const feedbackText = (feedback.error || feedback.message || "").toLowerCase();
  const feedbackLabel = busy
    ? "SCANNING"
    : feedback.success
      ? "RECORDED"
      : feedbackText.includes("not found") || feedbackText.includes("no matching")
        ? "NOT FOUND"
        : feedbackText.includes("arrival is already") || feedbackText.includes("no arrival") || feedbackText.includes("no open arrival") || feedbackText.includes("departure is on file")
          ? "CHECK EXIT"
          : feedback.error || feedback.message
            ? "ERROR"
            : "";

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-y-auto bg-black/90 p-3 backdrop-blur-sm sm:p-6">
      <div className="my-auto w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex min-h-14 items-center justify-between bg-primary px-4 py-2 text-white">
          <h3 className="text-lg font-bold">Scan Learner ID</h3>
          <button type="button" onClick={onClose} aria-label="Close camera scanner" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-2xl font-bold text-white/80 hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white">&times;</button>
        </div>
        <div className="p-4">
          {feedbackLabel && (
            <div
              role={busy || feedback.success ? "status" : "alert"}
              aria-live="assertive"
              className={`mb-3 rounded-xl border-2 px-3 py-4 text-center text-2xl font-black tracking-wide shadow-sm ${busy ? "border-blue-500 bg-blue-600 text-white" : feedback.success ? "border-green-600 bg-green-600 text-white" : feedbackLabel === "CHECK EXIT" ? "border-amber-500 bg-amber-400 text-black" : "border-red-600 bg-red-600 text-white"}`}
            >
              {feedbackLabel}
            </div>
          )}
          {error && (
            <div role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <p>{error}</p>
              <button type="button" onClick={retryCamera} className="mt-2 min-h-11 rounded-md bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2">Try camera again</button>
            </div>
          )}
          <div className="relative aspect-square max-h-[min(68vw,420px)] overflow-hidden rounded-xl border-2 border-primary/20">
            <Scanner
              key={scannerKey}
              constraints={{ facingMode: { ideal: "environment" } }}
              onScan={(result) => {
                const value = result?.[0]?.rawValue?.trim();
                if (!value) {
                  lastScannedValue.current = null;
                  return;
                }
                if (value === lastScannedValue.current) return;
                lastScannedValue.current = value;
                void onScan(value);
              }}
              onError={(err) => setError(cameraErrorMessage(err))}
            />
          </div>
          <p className="mt-4 text-center text-xs text-gray-500">Show learner QR code.</p>
          <div className="mt-3 text-center">
            <button type="button" onClick={() => setShowPermissionHelp(value => !value)} className="inline-flex min-h-11 items-center justify-center rounded-lg px-3 text-xs font-semibold text-blue-700 underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-blue-500">{showPermissionHelp ? "Hide camera instructions" : "Camera permission help"}</button>
          </div>
          {showPermissionHelp && <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3 text-left text-xs text-blue-950"><p className="font-semibold">Allow camera for this website</p><ol className="mt-1 list-decimal space-y-1 pl-5"><li>Select the lock/site information icon beside the browser address.</li><li>Open Site permissions or Permissions and set Camera to Allow.</li><li>Refresh the page, then reopen the scanner.</li></ol><p className="mt-2 text-blue-800">Your browser controls this setting. The school website cannot change it automatically.</p></div>}
        </div>
      </div>
    </div>
  );
}
