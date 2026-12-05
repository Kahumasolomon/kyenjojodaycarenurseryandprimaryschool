"use client";

export default function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark print:hidden"
    >
      Print / Save as PDF
    </button>
  );
}