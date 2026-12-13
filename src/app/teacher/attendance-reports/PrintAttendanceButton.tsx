"use client";

export default function PrintAttendanceButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print-button inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-800 sm:w-auto print:hidden"
    >
      <span aria-hidden="true">⎙</span>
      Print / Save as PDF
    </button>
  );
}
