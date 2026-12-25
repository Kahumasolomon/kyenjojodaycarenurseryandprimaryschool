"use client";

import { useState } from "react";

export default function ReportCardPdfDownloadButton({ filename }: { filename: string }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  async function downloadPdf() {
    const element = document.getElementById("report-card-pdf-document");
    if (!element) {
      setError("The report preview is unavailable. Refresh and try again.");
      return;
    }
    setDownloading(true);
    setError("");
    let content: HTMLElement | null = null;
    let previousTransform = "";
    let previousWidth = "";
    try {
      await Promise.all(Array.from(element.querySelectorAll("img")).map(async (img) => {
        if (!img.complete) await new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        });
        if (img.decode) await img.decode().catch(() => undefined);
      }));

      content = element.querySelector<HTMLElement>("[data-report-content]");
      const target = content || element;
      previousTransform = target.style.transform;
      previousWidth = target.style.width;
      const availableHeight = 1122;
      const actualHeight = target.scrollHeight;
      const fitScale = Math.min(1, availableHeight / Math.max(actualHeight, 1));
      if (fitScale < 1) {
        target.style.transformOrigin = "top left";
        target.style.transform = `scale(${fitScale})`;
        target.style.width = `${100 / fitScale}%`;
      }

      const html2pdfModule = await import("html2pdf.js");
      const html2pdf = (html2pdfModule as any).default || html2pdfModule;
      await html2pdf().set({
        margin: 0,
        filename,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          backgroundColor: "#ffffff",
          windowWidth: 794,
          logging: false,
        },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait", compress: true },
        pagebreak: { mode: ["css"], avoid: ["tr", "img"] },
      }).from(element).save();
    } catch (e) {
      console.error("Report card PDF download failed", e);
      setError("PDF download failed. Check that the photos and logo are available, then try again.");
    } finally {
      if (content) {
        content.style.transform = previousTransform;
        content.style.width = previousWidth;
        content.style.transformOrigin = "";
      }
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={downloadPdf} disabled={downloading}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-800 disabled:opacity-60">
        <span aria-hidden="true">↓</span>{downloading ? "Preparing PDF…" : "Download A4 PDF"}
      </button>
      {error && <p role="alert" className="max-w-xs text-right text-xs text-rose-700">{error}</p>}
    </div>
  );
}
