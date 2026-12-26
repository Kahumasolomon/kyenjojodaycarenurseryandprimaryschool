"use client";

import { useState } from "react";

type Learner = { id: string; name: string; className: string };

export default function MessageLearnerPicker({ learners }: { learners: Learner[] }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  const current = learners.find((learner) => learner.id === selected);

  return (
    <div className="relative w-fit max-w-full">
      <input type="hidden" name="learnerId" value={selected} />
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}
        className="flex min-h-9 max-w-full items-center justify-between gap-2 rounded-full border border-emerald-100 bg-white px-3 text-left text-[11px] font-semibold text-emerald-800 shadow-sm hover:bg-emerald-50">
        <span className="min-w-0 truncate">{current ? `About: ${current.name} · ${current.className}` : "General message · Choose a learner (optional)"}</span>
        <span className="shrink-0 text-base">{open ? "⌃" : "⌄"}</span>
      </button>
      {open && (
        <>
          <button type="button" aria-label="Close learner selection" onClick={() => setOpen(false)} className="fixed inset-0 z-20 cursor-default bg-black/10" />
          <div className="absolute bottom-full left-0 z-30 mb-2 max-h-[min(55dvh,360px)] w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button type="button" onClick={() => { setSelected(""); setOpen(false); }}
              className={`mb-1 flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm ${!selected ? "bg-emerald-50 font-semibold text-emerald-900" : "text-slate-700 hover:bg-slate-50"}`}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100">✉</span>
              <span>General message</span>
              {!selected && <span className="ml-auto text-emerald-700">✓</span>}
            </button>
            {learners.map((learner) => (
              <button key={learner.id} type="button" onClick={() => { setSelected(learner.id); setOpen(false); }}
                className={`flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-emerald-50 ${selected === learner.id ? "bg-emerald-50 text-emerald-900" : "text-slate-700"}`}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">{learner.name.slice(0,1).toUpperCase()}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{learner.name}</span><span className="block text-xs text-slate-500">{learner.className}</span></span>
                {selected === learner.id && <span className="text-emerald-700">✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
