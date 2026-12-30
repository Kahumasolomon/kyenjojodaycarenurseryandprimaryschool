"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  file: File;
  maxBytes: number;
  maxDimension: number;
  aspectRatio?: number;
  outputType?: "image/jpeg" | "image/png";
  label?: string;
  onCancel: () => void;
  onPrepared: (file: File, elapsedMs: number) => void;
};

function getCropRect(width: number, height: number, aspectRatio: number, zoom: number, horizontal: number, vertical: number) {
  if (aspectRatio <= 0) return { sx: 0, sy: 0, cropWidth: width, cropHeight: height };
  const sourceRatio = width / height;
  let cropWidth = width;
  let cropHeight = height;
  if (sourceRatio > aspectRatio) cropWidth = cropHeight * aspectRatio;
  else cropHeight = cropWidth / aspectRatio;
  cropWidth /= zoom;
  cropHeight /= zoom;
  const maxX = Math.max(0, width - cropWidth);
  const maxY = Math.max(0, height - cropHeight);
  const sx = Math.min(maxX, Math.max(0, maxX / 2 + horizontal * maxX / 2));
  const sy = Math.min(maxY, Math.max(0, maxY / 2 + vertical * maxY / 2));
  return { sx, sy, cropWidth, cropHeight };
}

export default function PhotoCropper({
  file, maxBytes, maxDimension, aspectRatio = 1, outputType = "image/jpeg", label = "photo",
  onCancel, onPrepared,
}: Props) {
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const [horizontal, setHorizontal] = useState(0);
  const [vertical, setVertical] = useState(0);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState("");
  const [previewAspectRatio, setPreviewAspectRatio] = useState(aspectRatio > 0 ? aspectRatio : 4 / 3);

  // Render the crop preview with the exact same source rectangle used by the
  // saved file, so the image the user approves is the image that gets uploaded.
  useEffect(() => {
    let cancelled = false;
    let bitmap: ImageBitmap | null = null;
    async function renderPreview() {
      try {
        bitmap = await createImageBitmap(file);
        if (cancelled) return;
        const canvas = previewCanvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context) return;
        const effectiveAspectRatio = aspectRatio > 0 ? aspectRatio : bitmap.width / bitmap.height;
        setPreviewAspectRatio(effectiveAspectRatio);
        const { sx, sy, cropWidth, cropHeight } = getCropRect(bitmap.width, bitmap.height, effectiveAspectRatio, zoom, horizontal, vertical);
        const width = 420;
        const height = Math.max(1, Math.round(width / effectiveAspectRatio));
        canvas.width = width;
        canvas.height = height;
        context.clearRect(0, 0, width, height);
        context.drawImage(bitmap, sx, sy, cropWidth, cropHeight, 0, 0, width, height);
      } catch {
        // The final preparation step below reports image decoding errors.
      } finally {
        bitmap?.close();
      }
    }
    void renderPreview();
    return () => { cancelled = true; };
  }, [file, aspectRatio, zoom, horizontal, vertical]);

  async function cropAndCompress() {
    const startedAt = performance.now();
    setPreparing(true);
    setError("");
    try {
      if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
      const bitmap = await createImageBitmap(file);
      try {
        const effectiveAspectRatio = aspectRatio > 0 ? aspectRatio : bitmap.width / bitmap.height;
        const { sx, sy, cropWidth, cropHeight } = getCropRect(bitmap.width, bitmap.height, effectiveAspectRatio, zoom, horizontal, vertical);

        // Profile pictures are tiny on screen; a 640px output is plenty and
        // avoids spending time encoding thousands of mostly invisible pixels.
        const profileSized = maxBytes <= 100 * 1024;
        let scale = Math.min(1, (profileSized ? Math.min(maxDimension, 640) : maxDimension) / Math.max(cropWidth, cropHeight));
        let result: Blob | null = null;
        let width = 1;
        let height = 1;

        // Reuse the same canvas for quality passes. Only redraw at most twice
        // if the image still exceeds the configured size limit.
        for (let sizePass = 0; sizePass < 3; sizePass++) {
          width = Math.max(1, Math.round(cropWidth * scale));
          height = Math.max(1, Math.round(cropHeight * scale));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const context = canvas.getContext("2d");
          if (!context) throw new Error("This browser cannot prepare the image.");
          context.drawImage(bitmap, sx, sy, cropWidth, cropHeight, 0, 0, width, height);

          const qualities = outputType === "image/jpeg"
            ? (sizePass === 0 ? [0.72, 0.58] : [0.5])
            : [undefined];
          for (const quality of qualities) {
            result = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, outputType, quality));
            if (result && result.size <= maxBytes) break;
          }
          if (result && result.size <= maxBytes) break;
          scale *= 0.82;
        }

        if (!result || result.size > maxBytes) throw new Error("This image is still too large after compression. Try zooming in or choosing a simpler image.");
        const extension = outputType === "image/png" ? "png" : "jpg";
        const prepared = new File([result], label + "." + extension, { type: outputType, lastModified: Date.now() });
        onPrepared(prepared, performance.now() - startedAt);
      } finally {
        bitmap.close();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The image could not be prepared.");
    } finally {
      setPreparing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/70 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="photo-crop-title">
      <div className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
        <h2 id="photo-crop-title" className="text-lg font-bold text-slate-900">{aspectRatio > 0 ? "Adjust and crop " : "Prepare "}{label}</h2>
        <p className="mt-1 text-sm text-slate-600">{aspectRatio > 0 ? "Move the framing and zoom in before the image is compressed and uploaded." : "The original photo framing is preserved while the image is compressed to 200 KB or less."}</p>
        <div className="mx-auto mt-4 overflow-hidden rounded-xl bg-slate-900" style={{ aspectRatio: String(previewAspectRatio), maxHeight: "min(52vh, 420px)" }}>
          <canvas ref={previewCanvasRef} aria-label="Preview of the exact cropped photo that will be saved" className="h-full w-full object-cover" />
        </div>
        {aspectRatio > 0 && <div className="mt-4 space-y-3">
          <label className="block text-xs font-semibold text-slate-700">Zoom: {zoom.toFixed(1)}×
            <input aria-label="Zoom image" type="range" min="1" max="3" step="0.1" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="mt-1 w-full" />
          </label>
          <label className="block text-xs font-semibold text-slate-700">Horizontal position
            <input aria-label="Horizontal crop position" type="range" min="-1" max="1" step="0.05" value={horizontal} onChange={(e) => setHorizontal(Number(e.target.value))} className="mt-1 w-full" />
          </label>
          <label className="block text-xs font-semibold text-slate-700">Vertical position
            <input aria-label="Vertical crop position" type="range" min="-1" max="1" step="0.05" value={vertical} onChange={(e) => setVertical(Number(e.target.value))} className="mt-1 w-full" />
          </label>
        </div>}
        {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={preparing} className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700">Cancel</button>
          <button type="button" onClick={cropAndCompress} disabled={preparing} className="min-h-11 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white disabled:opacity-60">{preparing ? "Compressing photo…" : aspectRatio > 0 ? "Crop and prepare" : "Compress and prepare"}</button>
        </div>
      </div>
    </div>
  );
}
