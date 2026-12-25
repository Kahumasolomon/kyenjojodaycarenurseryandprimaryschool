"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { saveAttendanceAction } from "./actions";
import QRScanner from "@/components/admin/QRScanner";

type Learner = {
  id: string;
  firstName: string;
  lastName: string;
  admissionNo: string;
  medicalAlert: string | null;
  classLevel: string;
  stream: string | null;
};

export default function TeacherAttendanceClient({
  learners,
  existingAttendance,
}: {
  learners: Learner[];
  existingAttendance: Record<string, string>;
}) {
  const [attendance, setAttendance] = useState<Record<string, string>>(existingAttendance);
  const classOptions = Array.from(new Set(learners.map((learner) => learner.classLevel))).sort();
  const [selectedClass, setSelectedClass] = useState(classOptions[0] || "");
  const visibleLearners = useMemo(
    () => learners.filter((learner) => learner.classLevel === selectedClass),
    [learners, selectedClass]
  );
  const [showScanner, setShowScanner] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const scanMessageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scanSucceeded = Boolean(scanMessage?.startsWith("Attendance"));

  useEffect(() => () => {
    if (scanMessageTimer.current) clearTimeout(scanMessageTimer.current);
  }, []);

  const showScanMessage = (message: string) => {
    if (scanMessageTimer.current) clearTimeout(scanMessageTimer.current);
    setScanMessage(message);
    scanMessageTimer.current = setTimeout(() => {
      setScanMessage(null);
      scanMessageTimer.current = null;
    }, 3000);
  };

  const handleScan = (scannedText: string) => {
    const learner = visibleLearners.find(
      (l) => l.admissionNo.trim().toLowerCase() === scannedText.trim().toLowerCase()
    );

    if (learner) {
      setAttendance((prev) => ({ ...prev, [learner.id]: "PRESENT" }));
      showScanMessage("Attendance marked present. Save the register to finish.");
    } else {
      showScanMessage("No matching Admission Number in the selected class.");
    }
  };

  return (
    <div className="rounded-lg border border-primary/20 bg-white shadow-sm overflow-hidden relative">
      {showScanner && (
        <QRScanner
          onScan={handleScan}
          onClose={() => setShowScanner(false)}
          feedback={{
            error: scanMessage && !scanSucceeded ? scanMessage : null,
            success: scanSucceeded,
            message: scanMessage,
          }}
          busy={false}
        />
      )}

      <div className="bg-primary/5 px-4 py-3 border-b border-primary/10 flex justify-between items-center">
        <div>
          <h2 className="font-semibold text-primary">Daily Class Attendance</h2>
          {classOptions.length > 1 && (
            <select
              aria-label="Select class for attendance"
              value={selectedClass}
              onChange={(event) => setSelectedClass(event.target.value)}
              className="mt-2 min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              {classOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowScanner(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-gray-900 px-3 py-2 text-sm font-bold text-white transition hover:bg-black focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Scan ID
        </button>
      </div>

      {scanMessage && (
        <div role="status" aria-live="polite" aria-atomic="true" className={`px-4 py-3 text-sm font-semibold ${scanSucceeded ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>
          {scanMessage}
        </div>
      )}

      <form action={saveAttendanceAction} className="p-4">
        <input type="hidden" name="classLevel" value={selectedClass} />
        {visibleLearners.length === 0 ? (
          <p className="text-sm text-gray-500">No active learners found in your assigned class.</p>
        ) : (
          <div className="mb-4 space-y-2">
            <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-4 px-3 py-2 text-xs font-bold uppercase text-gray-500 md:grid">
              <span>Admission number</span><span>Learner</span><span className="text-center">Attendance status</span>
            </div>
            {visibleLearners.map((learner) => {
              const currentStatus = attendance[learner.id] || "PRESENT";
              return (
                <article key={learner.id} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center md:gap-4 md:rounded-lg md:shadow-none">
                  <input type="hidden" name="learnerIds" value={learner.id} />
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 md:hidden">Admission number</p>
                    <p className="font-medium text-slate-700">{learner.admissionNo}</p>
                  </div>
                  <div className="mt-2 min-w-0 md:mt-0">
                    <p className="font-semibold text-slate-900">{learner.firstName} {learner.lastName}</p>
                    {learner.medicalAlert && <p className="mt-1 text-xs font-semibold text-red-600" title={learner.medicalAlert}>Medical alert: {learner.medicalAlert}</p>}
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 md:mt-0 md:min-w-[270px] md:border-0 md:pt-0">
                    {(["PRESENT", "ABSENT", "LATE"] as const).map((status) => (
                      <label key={status} className={`flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-lg border px-1 text-xs font-semibold md:min-h-9 ${currentStatus === status ? "border-primary bg-primary/5 text-primary" : "border-slate-200 text-slate-600"}`}>
                        <input type="radio" name={`status_${learner.id}`} value={status} checked={currentStatus === status} onChange={() => setAttendance((prev) => ({ ...prev, [learner.id]: status }))} className="h-4 w-4" />
                        {status === "PRESENT" ? "Present" : status === "ABSENT" ? "Absent" : "Late"}
                      </label>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {visibleLearners.length > 0 && (
          <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">
            Save class attendance
          </button>
        )}
      </form>
    </div>
  );
}
