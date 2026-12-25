"use client";

import { useState } from "react";

export default function PrintReportCardsButton({
  disabled = false,
  filename = "class-report-cards.pdf",
}: {
  disabled?: boolean;
  filename?: string;
}) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  async function waitForImages() {
    await Promise.all(Array.from(document.querySelectorAll("#class-report-cards-document img")).map(async (img) => {
      const image = img as HTMLImageElement;
      if (!image.complete) await new Promise<void>((resolve) => {
        image.addEventListener("load", () => resolve(), { once: true });
        image.addEventListener("error", () => resolve(), { once: true });
      });
      if (image.decode) await image.decode().catch(() => undefined);
    }));
  }

  async function downloadPdf() {
    const element = document.getElementById("class-report-cards-document");
    if (!element || downloading) return;
    setDownloading(true);
    setError("");
    try {
      await waitForImages();
      const html2pdfImport = await import("html2pdf.js");
      const html2pdf = (html2pdfImport as any).default || html2pdfImport;
      await html2pdf().set({
        margin: [8, 8, 8, 8],
        filename,
        image: { type: "jpeg", quality: 0.96 },
        html2canvas: { scale: 2, useCORS: true, allowTaint: false, backgroundColor: "#ffffff", logging: false, ignoreElements: (element: Element) => element.classList.contains("print-hide") },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait", compress: true },
        pagebreak: { mode: ["css", "legacy"], avoid: [".report-card"] },
      }).from(element).save();
    } catch (e) {
      console.error("Class report PDF download failed", e);
      setError("The class PDF could not be prepared. Check that the school logo and learner photos are available, then try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={disabled} onClick={async () => { await waitForImages(); window.print(); }}
        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
        Print report cards
      </button>
      <button type="button" disabled={disabled || downloading} onClick={downloadPdf}
        className="min-h-11 w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">
        {downloading ? "Preparing class PDF…" : "Download class PDF"}
      </button>
      {error && <p role="alert" className="w-full text-xs text-rose-700">{error}</p>}
    </div>
  );
}
