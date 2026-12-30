"use client";

import { useEffect, useState } from "react";

type GalleryItem = { id: string; caption: string };

export default function Gallery({ items }: { items: GalleryItem[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<"next" | "previous">("next");
  const [hovered, setHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (items.length < 2 || hovered || selected || reducedMotion) return;
    const timer = window.setInterval(() => {
      setDirection("next");
      setActiveIndex((current) => (current + 1) % items.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [items.length, hovered, selected, reducedMotion]);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, items.length]);

  if (!items?.length) return null;

  const active = items[activeIndex % items.length];
  const imageUrl = (item: GalleryItem) => `/api/gallery/${encodeURIComponent(item.id)}`;
  function step(amount: number) {
    setDirection(amount > 0 ? "next" : "previous");
    setActiveIndex((current) => (current + amount + items.length) % items.length);
  }

  return (
    <section aria-labelledby="gallery-heading" className="mx-auto max-w-7xl px-4 py-14 sm:py-16">
      <div className="mb-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">Our school in pictures</p>
        <h2 id="gallery-heading" className="font-serif text-3xl font-bold text-primary sm:text-4xl">
          Moments at Our School
        </h2>
        <p className="mt-2 max-w-xl text-sm text-gray-600 sm:text-base">
          A glimpse of learning, friendship, discovery and everyday school life.
        </p>
      </div>

      <div
        className="relative mx-auto w-full max-w-5xl"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHovered(false);
        }}
        onTouchStart={() => setHovered(true)}
        onTouchEnd={() => setHovered(false)}
      >
        <button
          type="button"
          onClick={() => setSelected(active)}
          aria-label={`View photo: ${active.caption || "School moment"}`}
          className="group relative block h-[19rem] w-full bg-transparent text-left sm:h-[30rem]"
        >
          <img
            key={active.id}
            src={imageUrl(active)}
            alt={active.caption || "School moment"}
            loading="eager"
            className={`gallery-photo gallery-photo-${direction} h-full w-full object-cover shadow-[0_18px_38px_rgba(15,23,42,0.24)]`}
          />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/10" />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 px-6 pb-6 text-xl font-bold leading-snug text-white drop-shadow-lg transition-all duration-300 group-hover:pb-8 group-hover:text-2xl sm:px-9 sm:pb-9 sm:text-2xl sm:group-hover:text-3xl">
            {active.caption || "A moment at our school"}
          </span>
          <span className="pointer-events-none absolute right-5 top-5 rounded-full bg-black/35 px-3 py-1.5 text-xs font-semibold text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
            View photo
          </span>
        </button>

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/35 bg-slate-950/20 text-2xl text-white shadow-lg backdrop-blur-md transition hover:scale-110 hover:bg-slate-950/45 focus:outline-none focus:ring-2 focus:ring-white sm:left-5 sm:h-14 sm:w-14"
            >
              <span aria-hidden="true">‹</span>
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 z-10 flex h-11 w-11 translate-y-[-50%] items-center justify-center rounded-full border border-white/35 bg-slate-950/20 text-2xl text-white shadow-lg backdrop-blur-md transition hover:scale-110 hover:bg-slate-950/45 focus:outline-none focus:ring-2 focus:ring-white sm:right-5 sm:h-14 sm:w-14"
            >
              <span aria-hidden="true">›</span>
            </button>
          </>
        )}
        {items.length > 1 && (
          <div className="mt-3 flex items-center justify-center gap-1.5" aria-label={`Photo ${activeIndex + 1} of ${items.length}`}>
            {items.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setDirection(index >= activeIndex ? "next" : "previous");
                  setActiveIndex(index);
                }}
                aria-label={`Show photo ${index + 1}`}
                aria-current={index === activeIndex ? "true" : undefined}
                className={`h-1.5 rounded-full transition-all ${index === activeIndex ? "w-7 bg-primary" : "w-1.5 bg-primary/25 hover:bg-primary/55"}`}
              />
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm animate-[galleryFadeIn_220ms_ease-out]"
          role="dialog"
          aria-modal="true"
          aria-label={selected.caption || "School gallery photo"}
          onClick={() => setSelected(null)}
        >
          <div className="relative w-full max-w-5xl animate-[galleryRiseIn_320ms_cubic-bezier(0.2,0.8,0.2,1)]" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close photo"
              className="absolute -right-1 -top-12 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white"
            >
              Close ✕
            </button>
            <img src={imageUrl(selected)} alt={selected.caption || "School moment"} className="max-h-[76vh] w-full rounded-2xl bg-black object-contain shadow-2xl" />
            {selected.caption && <p className="px-2 pt-4 text-center text-lg font-semibold text-white sm:text-2xl">{selected.caption}</p>}
          </div>
        </div>
      )}

      <style jsx>{`
        .gallery-photo-next { animation: galleryPushNext 680ms cubic-bezier(.2,.75,.25,1) both; }
        .gallery-photo-previous { animation: galleryPushPrevious 680ms cubic-bezier(.2,.75,.25,1) both; }
        @keyframes galleryPushNext {
          0% { opacity: .25; transform: translateX(7%) scale(1.045); filter: blur(9px); }
          55% { opacity: .8; filter: blur(3px); }
          100% { opacity: 1; transform: translateX(0) scale(1); filter: blur(0); }
        }
        @keyframes galleryPushPrevious {
          0% { opacity: .25; transform: translateX(-7%) scale(.96); filter: blur(9px); }
          55% { opacity: .8; filter: blur(3px); }
          100% { opacity: 1; transform: translateX(0) scale(1); filter: blur(0); }
        }
        @keyframes galleryFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes galleryRiseIn {
          from { opacity: 0; transform: translateY(24px) scale(.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .gallery-photo-next, .gallery-photo-previous { animation: none !important; }
        }
      `}</style>
    </section>
  );
}
