"use client";

export default function ReportCardPdfDownloadButton({ filename }: { filename: string }) {
  function printReport() {
    const originalTitle = document.title;
    document.title = filename.replace(/\.pdf$/i, "");
    window.addEventListener("afterprint", () => { document.title = originalTitle; }, { once: true });
    window.print();
  }

  return (
    <button type="button" onClick={printReport}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-800 print:hidden">
      Print / Save PDF
    </button>
  );
}
