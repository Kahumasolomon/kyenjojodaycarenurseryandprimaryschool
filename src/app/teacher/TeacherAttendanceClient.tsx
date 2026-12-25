"use client";

import { useMemo, useState } from "react";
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
  const scanSucceeded = Boolean(scanMessage?.startsWith("Attendance"));

  const handleScan = (scannedText: string) => {
    const learner = visibleLearners.find(
      (l) => l.admissionNo.trim().toLowerCase() === scannedText.trim().toLowerCase()
    );

    if (learner) {
      setAttendance((prev) => ({ ...prev, [learner.id]: "PRESENT" }));
      setScanMessage("Attendance marked present. Save the register to finish.");
      setTimeout(() => setScanMessage(null), 3000);
    } else {
      setScanMessage("No matching Admission Number in the selected class.");
      setTimeout(() => setScanMessage(null), 3000);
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
              value={selectedClass}
              onChange={(event) => setSelectedClass(event.target.value)}
              className="mt-2 rounded border px-2 py-1 text-sm"
            >
              {classOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowScanner(true)}
          className="bg-gray-900 text-white px-3 py-1.5 rounded text-sm font-bold hover:bg-black transition flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Scan ID
        </button>
      </div>

      {scanMessage && (
        <div className={`px-4 py-2 text-sm font-bold ${scanSucceeded ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>
          {scanMessage}
        </div>
      )}

      <form action={saveAttendanceAction} className="p-4">
        <input type="hidden" name="classLevel" value={selectedClass} />
        {visibleLearners.length === 0 ? (
          <p className="text-sm text-gray-500">No active learners found in your assigned class.</p>
        ) : (
          <div className="mb-4 space-y-3 md:hidden">
            {visibleLearners.map((learner) => {
              const currentStatus = attendance[learner.id] || "PRESENT";
              return (
                <article key={learner.id} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                  <input type="hidden" name="learnerIds" value={learner.id} />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{learner.firstName} {learner.lastName}</p>
                      <p className="text-xs text-slate-500">{learner.admissionNo}</p>
                    </div>
                    {learner.medicalAlert && <span className="shrink-0 text-xs font-semibold text-red-600" title={learner.medicalAlert}>Medical alert</span>}
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
                    {(["PRESENT", "ABSENT", "LATE"] as const).map((status) => (
                      <label key={status} className={`flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-lg border px-1 text-xs font-semibold ${currentStatus === status ? "border-primary bg-primary/5 text-primary" : "border-slate-200 text-slate-600"}`}>
                        <input type="radio" name={`status_${learner.id}`} value={status} checked={currentStatus === status} onChange={() => setAttendance((prev) => ({ ...prev, [learner.id]: status }))} className="h-4 w-4" />
                        {status === "PRESENT" ? "Present" : status === "ABSENT" ? "Absent" : "Late"}
                      </label>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
          <div className="hidden md:block">
          <table className="w-full text-left text-sm mb-4">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-3 py-2">Adm No</th>
                <th className="px-3 py-2">Learner Name</th>
                <th className="px-3 py-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleLearners.map((learner) => {
                const currentStatus = attendance[learner.id] || "PRESENT";
                return (
                  <tr key={learner.id}>
                    <td className="px-3 py-3 text-gray-600">{learner.admissionNo}</td>
                    <td className="px-3 py-3 font-medium">
                      {learner.firstName} {learner.lastName}
                      {learner.medicalAlert && <span className="ml-2 text-red-500 font-bold" title={learner.medicalAlert}>⚠️</span>}
                    </td>
                    <td className="px-3 py-3 text-center space-x-2">
                      <input type="hidden" name="learnerIds" value={learner.id} />
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name={`status_${learner.id}`}
                          value="PRESENT"
                          checked={currentStatus === "PRESENT"}
                          onChange={() => setAttendance((prev) => ({ ...prev, [learner.id]: "PRESENT" }))}
                          className="text-primary"
                        />
                        <span>Present</span>
                      </label>
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name={`status_${learner.id}`}
                          value="ABSENT"
                          checked={currentStatus === "ABSENT"}
                          onChange={() => setAttendance((prev) => ({ ...prev, [learner.id]: "ABSENT" }))}
                          className="text-red-500"
                        />
                        <span>Absent</span>
                      </label>
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name={`status_${learner.id}`}
                          value="LATE"
                          checked={currentStatus === "LATE"}
                          onChange={() => setAttendance((prev) => ({ ...prev, [learner.id]: "LATE" }))}
                          className="text-yellow-500"
                        />
                        <span>Late</span>
                      </label>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
        {visibleLearners.length > 0 && (
          <button type="submit" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark">
            Save class attendance
          </button>
        )}
      </form>
    </div>
  );
}
