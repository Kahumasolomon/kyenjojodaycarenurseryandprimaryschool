"use client";

import { useState } from "react";
import { Scanner } from "@yudiel/react-qr-scanner";

export default function QRScanner({ 
  onScan, 
  onClose 
}: { 
  onScan: (text: string) => void, 
  onClose: () => void 
}) {
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-black/90 backdrop-blur-sm p-4 sm:p-10 items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-2xl overflow-hidden shadow-2xl">
        <div className="bg-primary px-4 py-3 flex justify-between items-center text-white">
          <h3 className="font-bold text-lg">Scan Learner ID</h3>
          <button onClick={onClose} className="text-white/80 hover:text-white font-bold text-xl">&times;</button>
        </div>
        
        <div className="p-4">
          {error && <p className="text-red-600 text-sm mb-2">{error}</p>}
          
          <div className="rounded-xl overflow-hidden border-2 border-primary/20 aspect-square relative">
            <Scanner
              onScan={(result) => {
                if (result && result.length > 0) {
                  onScan(result[0].rawValue);
                  onClose();
                }
              }}
              onError={(err) => setError("Camera access denied. Please enable camera permissions.")}
              components={{
                audio: true,
                onOff: true,
                finder: true,
              }}
            />
          </div>
          
          <p className="text-center text-xs text-gray-500 mt-4">
            Point the camera at the QR code on the learner's ID card.
          </p>
        </div>
      </div>
    </div>
  );
}