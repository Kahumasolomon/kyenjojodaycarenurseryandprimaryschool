"use client";

import { useState } from "react";
import { Scanner } from "@yudiel/react-qr-scanner";

function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Camera permission is blocked for this website. Allow Camera in your browser's site settings, then tap Scan again.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera was found on this device. Use manual admission-number entry instead.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "The camera could not start. Close other apps using the camera, then try again.";
  }
  if (name === "OverconstrainedError") {
    return "The requested camera is unavailable. Check that your device camera is connected and try again.";
  }
  return "The camera could not be opened. Check this website's camera permission and make sure you are using HTTPS.";
}

export default function QRScanner({
  onScan,
  onClose
}: {
  onScan: (text: string) => void,
  onClose: () => void
}) {
  const [error, setError] = useState<string | null>(null);
  const [showPermissionHelp, setShowPermissionHelp] = useState(false);

  // The Scanner owns the camera stream for its full lifetime. Do not open a
  // temporary stream and immediately stop it before mounting the QR scanner.
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-5">
          <h3 className="text-lg font-bold">Camera requires HTTPS</h3>
          <p className="mt-2 text-sm text-gray-700">Open the school website using its secure HTTPS address before scanning.</p>
          <button type="button" onClick={onClose} className="mt-4 w-full rounded bg-primary px-4 py-2 font-semibold text-white">Close</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm sm:p-10">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-primary px-4 py-3 text-white">
          <h3 className="text-lg font-bold">Scan Learner ID</h3>
          <button type="button" onClick={onClose} aria-label="Close camera scanner" className="text-xl font-bold text-white/80 hover:text-white">&times;</button>
        </div>
        <div className="p-4">
          {error && <div role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          <div className="relative aspect-square overflow-hidden rounded-xl border-2 border-primary/20">
            <Scanner
              constraints={{ facingMode: { ideal: "environment" } }}
              onScan={(result) => {
                if (result && result.length > 0) onScan(result[0].rawValue);
              }}
              onError={(err) => setError(cameraErrorMessage(err))}
            />
          </div>
          <p className="mt-4 text-center text-xs text-gray-500">Point the camera at the learner’s Admission Number QR code.</p>
          <div className="mt-3 text-center">
            <button type="button" onClick={() => setShowPermissionHelp(value => !value)} className="text-xs font-semibold text-blue-700 underline underline-offset-2">{showPermissionHelp ? "Hide camera instructions" : "Camera permission help"}</button>
          </div>
          {showPermissionHelp && <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3 text-left text-xs text-blue-950"><p className="font-semibold">Allow camera for this website</p><ol className="mt-1 list-decimal space-y-1 pl-5"><li>Select the lock/site information icon beside the browser address.</li><li>Open Site permissions or Permissions and set Camera to Allow.</li><li>Refresh the page, then reopen the scanner.</li></ol><p className="mt-2 text-blue-800">Your browser controls this setting. The school website cannot change it automatically.</p></div>}
        </div>
      </div>
    </div>
  );
}
