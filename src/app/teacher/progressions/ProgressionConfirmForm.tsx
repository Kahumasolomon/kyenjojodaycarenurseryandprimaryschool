"use client";

import { useRef, useState, type ReactNode, type FormEvent } from "react";

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  early: boolean;
  learnerName: string;
  currentClass: string;
  className?: string;
  children: ReactNode;
};

export default function ProgressionConfirmForm({
  action,
  early,
  learnerName,
  currentClass,
  className,
  children,
}: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const confirmedRef = useRef(false);
  const [proposedClass, setProposedClass] = useState("");
  const [targetYear, setTargetYear] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!early || confirmedRef.current) return;
    const values = new FormData(event.currentTarget);
    if (values.get("recommendationType") !== "PROMOTE") return;
    event.preventDefault();
    setProposedClass(String(values.get("proposedClassLevel") || "the next class"));
    setTargetYear(String((values.get("targetYearId") && event.currentTarget.querySelector<HTMLSelectElement>('select[name="targetYearId"] option:checked')?.textContent) || "the selected academic year"));
    setDialogOpen(true);
  }

  function confirmRequest() {
    confirmedRef.current = true;
    setDialogOpen(false);
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <form ref={formRef} action={action} onSubmit={handleSubmit} className={className}>
        {children}
      </form>
      {dialogOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="early-promotion-title" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800" aria-hidden="true">!</div>
              <div>
                <h2 id="early-promotion-title" className="text-lg font-bold text-slate-900">Confirm early promotion request</h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">You are requesting to promote this learner before Term 3.</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
              <p><span className="text-slate-500">Learner:</span> <b>{learnerName}</b></p>
              <p className="mt-1"><span className="text-slate-500">Current class:</span> <b>{currentClass}</b></p>
              <p className="mt-1"><span className="text-slate-500">Proposed class:</span> <b>{proposedClass}</b></p>
              <p className="mt-1"><span className="text-slate-500">Academic year:</span> <b>{targetYear}</b></p>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">Your own password is required now. Admin and the Head Teacher must each confirm separately with their own passwords. The learner's real class will not change unless all approvals and the normal parent-response process are completed.</p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setDialogOpen(false)} className="min-h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700">Cancel</button>
              <button type="button" onClick={confirmRequest} className="min-h-10 rounded-lg bg-indigo-700 px-4 text-sm font-semibold text-white">Continue</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
