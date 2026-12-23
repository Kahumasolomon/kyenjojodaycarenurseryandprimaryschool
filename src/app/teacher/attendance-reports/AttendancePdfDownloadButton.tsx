"use client";

import { useState } from "react";

type AttendancePdfDownloadButtonProps = {
  filename: string;
};

export default function AttendancePdfDownloadButton({
  filename,
}: AttendancePdfDownloadButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  async function downloadPdf() {
    const documentElement = document.getElementById("attendance-pdf-document");
    if (!documentElement) {
      setError("The report preview could not be found. Refresh the page and try again.");
      return;
    }

    setDownloading(true);
    setError("");
    try {
      await Promise.all(Array.from(documentElement.querySelectorAll("img")).map(async (img) => {
        if (!img.complete) await new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        });
        if (img.decode) await img.decode().catch(() => undefined);
      }));
      const html2pdfModule = await import("html2pdf.js");
      const html2pdf = (html2pdfModule as any).default || html2pdfModule;
      await html2pdf()
        .set({
          margin: 0,
          filename,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: "#ffffff",
            windowWidth: 794,
          },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          pagebreak: { mode: ["css", "legacy"], avoid: ["tr"] },
        })
        .from(documentElement)
        .save();
    } catch (downloadError) {
      console.error("Attendance PDF generation failed", downloadError);
      setError("PDF download failed. Please refresh the page and try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="print-button flex flex-col items-stretch gap-1 sm:items-end">
      <button
        type="button"
        onClick={downloadPdf}
        disabled={downloading}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        <span aria-hidden="true">↓</span>
        {downloading ? "Preparing PDF…" : "Download PDF"}
      </button>
      {error && <p role="alert" className="max-w-xs text-xs text-rose-700">{error}</p>}
    </div>
  );
}
