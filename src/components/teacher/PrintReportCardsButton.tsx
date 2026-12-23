"use client";

export default function PrintReportCardsButton({ disabled = false }: { disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={async () => {
        await Promise.all(Array.from(document.querySelectorAll(".report-card img")).map(async (img) => {
          const image = img as HTMLImageElement;
          if (!image.complete) await new Promise<void>((resolve) => {
            image.addEventListener("load", () => resolve(), { once: true });
            image.addEventListener("error", () => resolve(), { once: true });
          });
          if (image.decode) await image.decode().catch(() => undefined);
        }));
        window.print();
      }}
      className="min-h-11 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
    >
      Print report cards
    </button>
  );
}
