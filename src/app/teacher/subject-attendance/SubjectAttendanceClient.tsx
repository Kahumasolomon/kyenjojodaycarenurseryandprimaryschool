"use client";

import { FormEvent, useMemo, useState } from "react";
import QRScanner from "@/components/admin/QRScanner";
import { saveSubjectAttendanceAction } from "./actions";

type Assignment = { subjectId: string; subjectName: string; classLevel: string; stream: string };
type Learner = { id: string; firstName: string; lastName: string; admissionNo: string; classLevel: string; stream: string | null };

export default function SubjectAttendanceClient({ assignments, learners, initialSelectedKey }: { assignments: Assignment[]; learners: Learner[]; initialSelectedKey?: string }) {
  const [selectedKey, setSelectedKey] = useState(initialSelectedKey || (assignments[0] ? `${assignments[0].subjectId}|${assignments[0].classLevel}|${assignments[0].stream}` : ""));
  const [scannedIds, setScannedIds] = useState<string[]>([]);
  const [showScanner, setShowScanner] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const selected = assignments.find((item) => `${item.subjectId}|${item.classLevel}|${item.stream}` === selectedKey);
  const classLearners = useMemo(() => selected ? learners.filter((learner) =>
    learner.classLevel === selected.classLevel && (!selected.stream || (learner.stream || "") === selected.stream)
  ) : [], [learners, selected]);
  const scanned = classLearners.filter((learner) => scannedIds.includes(learner.id));
  const scanSucceeded = message.startsWith("Learner marked present") || message.startsWith("Learner is already");

  const addLearner = (code: string) => {
    if (!selected) return;
    const normalized = code.trim().toLowerCase();
    const learner = classLearners.find((item) =>
      item.admissionNo.trim().toLowerCase() === normalized
    );
    if (!learner) {
      setMessage("Learner not found in the selected class or stream.");
      return;
    }
    if (scannedIds.includes(learner.id)) {
      setMessage("Learner is already on this lesson attendance list.");
      return;
    }
    setScannedIds((current) => current.includes(learner.id) ? current : [...current, learner.id]);
    setMessage("Learner marked present for this lesson. Save attendance to finish.");
    setManualCode("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || scannedIds.length === 0) return;
    setSaving(true);
    setMessage("");
    const data = new FormData();
    data.set("subjectId", selected.subjectId);
    data.set("classLevel", selected.classLevel);
    data.set("stream", selected.stream);
    scannedIds.forEach((id) => data.append("learnerIds", id));
    try {
      const result = await saveSubjectAttendanceAction(data);
      setMessage(result.message);
      if (result.success) setScannedIds([]);
    } catch {
      setMessage("Could not save attendance. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {assignments.length === 0 ? (
        <div className="rounded border bg-white p-5 text-sm text-gray-600">No subject/class assignments are configured for this teacher yet. Ask the administrator to assign subjects and classes.</div>
      ) : (
        <>
          <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
            <label className="block text-sm font-semibold text-gray-700">Subject and class</label>
            <select value={selectedKey} onChange={(event) => { setSelectedKey(event.target.value); setScannedIds([]); setMessage(""); }} className="mt-2 min-h-12 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base">
              {assignments.map((item) => {
                const key = `${item.subjectId}|${item.classLevel}|${item.stream}`;
                return <option key={key} value={key}>{item.subjectName} — {item.classLevel}{item.stream ? ` / ${item.stream}` : ""}</option>;
              })}
            </select>
            <p className="mt-2 text-xs text-gray-500">Scan or enter learner IDs for this lesson. Attendance is stored separately from daily class attendance.</p>
          </section>

          {selected && (
            <section className="rounded-lg border bg-white p-4">
              <div className="mb-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => setShowScanner(true)} className="min-h-11 rounded-xl bg-gray-900 px-4 py-2 text-sm font-semibold text-white">Scan learner QR</button>
                <form onSubmit={(event) => { event.preventDefault(); addLearner(manualCode); }} className="flex min-w-0 flex-1 gap-2">
                  <input value={manualCode} onChange={(event) => setManualCode(event.target.value)} placeholder="Learner Admission Number" className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                  <button type="submit" className="min-h-11 shrink-0 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold">Add</button>
                </form>
              </div>
              {showScanner && (
                <QRScanner
                  onScan={addLearner}
                  onClose={() => setShowScanner(false)}
                  feedback={{
                    error: message && !scanSucceeded ? message : null,
                    success: scanSucceeded,
                    message: message || null,
                  }}
                  busy={saving}
                />
              )}
              {message && (
                <p role="status" aria-live="polite" className={`mb-3 rounded-xl p-3 text-sm ${scanSucceeded ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
                  {message}
                </p>
              )}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-primary">Scanned learners</h2>
                <span className="text-sm text-gray-600">{scanned.length} added</span>
              </div>
              {scanned.length === 0 ? <p className="text-sm text-gray-500">No learners scanned yet.</p> : (
                <ul className="divide-y">
                  {scanned.map((learner) => <li key={learner.id} className="flex min-h-11 flex-wrap items-center justify-between gap-2 py-2 text-sm"><span className="min-w-0"><span className="block font-medium text-slate-900">{learner.firstName} {learner.lastName}</span><span className="text-xs text-slate-500">{learner.admissionNo}</span></span><span className="ml-2 shrink-0 text-xs font-medium text-green-700">Present</span></li>)}
                </ul>
              )}
              <form onSubmit={handleSubmit} className="mt-4">
                <button type="submit" disabled={saving || scanned.length === 0} className="min-h-11 w-full rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">{saving ? "Saving..." : "Save lesson attendance"}</button>
              </form>
            </section>
          )}
        </>
      )}
    </div>
  );
}
