"use client";

import { useEffect, useState } from "react";

type GalleryItem = { id: string; caption: string };

export default function Gallery({ items }: { items: GalleryItem[] }) {
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [direction, setDirection] = useState<"normal" | "reverse">("normal");
  const [speedBoost, setSpeedBoost] = useState(false);
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!speedBoost) return;
    const timeout = window.setTimeout(() => setSpeedBoost(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [speedBoost]);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  if (!items?.length) return null;

  const duplicated = [...items, ...items];
  const imageUrl = (item: GalleryItem) => `/api/gallery/${encodeURIComponent(item.id)}`;
  const moveGallery = (nextDirection: "normal" | "reverse") => {
    setDirection(nextDirection);
    setSpeedBoost(true);
  };

  return (
    <section aria-labelledby="gallery-heading" className="mx-auto max-w-7xl px-4 py-14 sm:py-16">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">Our school in pictures</p>
          <h2 id="gallery-heading" className="font-serif text-3xl font-bold text-primary sm:text-4xl">
            Moments at Our School
          </h2>
          <p className="mt-2 max-w-xl text-sm text-gray-600 sm:text-base">
            A glimpse of learning, friendship, discovery and everyday school life.
          </p>
        </div>
        <div className="flex items-center gap-2" aria-label="Gallery navigation">
          <button
            type="button"
            onClick={() => moveGallery("reverse")}
            aria-label="Move gallery left"
            title="Previous photos"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-primary/25 bg-white text-2xl font-semibold text-primary shadow-sm transition hover:-translate-y-0.5 hover:bg-primary hover:text-white focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2"
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            onClick={() => moveGallery("normal")}
            aria-label="Move gallery right"
            title="Next photos"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-primary/25 bg-white text-2xl font-semibold text-primary shadow-sm transition hover:-translate-y-0.5 hover:bg-primary hover:text-white focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2"
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      <div
        className="gallery-motion-window -my-5 overflow-hidden py-5"
        onMouseEnter={() => setInteractionPaused(true)}
        onMouseLeave={() => setInteractionPaused(false)}
        onFocus={() => setInteractionPaused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setInteractionPaused(false);
        }}
        onTouchStart={() => setInteractionPaused(true)}
        onTouchEnd={() => setInteractionPaused(false)}
      >
        <ul
          className="gallery-motion-track flex w-max items-stretch gap-4 py-2 sm:gap-5"
          style={{
            animationPlayState: interactionPaused || reducedMotion ? "paused" : "running",
            animationDirection: direction,
            animationDuration: speedBoost ? "1.8s" : "38s",
          }}
        >
          {duplicated.map((item, index) => (
            <li key={`${item.id}-${index}`} className="w-72 shrink-0 sm:w-[26rem]">
              <button
                type="button"
                onClick={() => setSelected(item)}
                aria-label={`View photo: ${item.caption || "School moment"}`}
                className="group relative block h-52 w-full overflow-hidden rounded-2xl bg-gray-100 text-left shadow-md transition duration-500 ease-out hover:-translate-y-2 hover:shadow-2xl focus-visible:-translate-y-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/50 sm:h-64"
              >
                <img
                  src={imageUrl(item)}
                  alt={item.caption || "School moment"}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-110 group-focus-visible:scale-110"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-100" />
                <span className="absolute inset-x-0 bottom-0 p-4 text-base font-semibold leading-snug text-white drop-shadow-md transition-all duration-500 group-hover:px-5 group-hover:pb-5 group-hover:text-xl sm:text-lg sm:group-hover:text-2xl">
                  {item.caption || "A moment at our school"}
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-primary opacity-0 shadow transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                  View photo
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm animate-[galleryFadeIn_220ms_ease-out]"
          role="dialog"
          aria-modal="true"
          aria-label={selected.caption || "School gallery photo"}
          onClick={() => setSelected(null)}
        >
          <div
            className="relative w-full max-w-5xl animate-[galleryRiseIn_320ms_cubic-bezier(0.2,0.8,0.2,1)]"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close photo"
              className="absolute -right-1 -top-12 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white"
            >
              Close ✕
            </button>
            <img
              src={imageUrl(selected)}
              alt={selected.caption || "School moment"}
              className="max-h-[76vh] w-full rounded-2xl bg-black object-contain shadow-2xl"
            />
            {selected.caption && (
              <p className="px-2 pt-4 text-center text-lg font-semibold text-white sm:text-2xl">
                {selected.caption}
              </p>
            )}
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes galleryDrift {
          0% { transform: translateX(0); }
          25% { transform: translateX(-30%); }
          75% { transform: translateX(-40%); }
          100% { transform: translateX(-50%); }
        }
        .gallery-motion-track {
          animation-name: galleryDrift;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        @keyframes galleryFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes galleryRiseIn {
          from { opacity: 0; transform: translateY(24px) scale(.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .gallery-motion-track { animation: none !important; }
          .gallery-motion-window :global(*) { transition: none !important; }
        }
      `}</style>
    </section>
  );
}
