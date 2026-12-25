"use client";

import { useEffect, useState } from "react";

export default function Gallery({ items }: { items: any[] }) {
  const [paused, setPaused] = useState(false);
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (!items || items.length === 0) return null;

  const duplicated = [...items, ...items];
  const animClass = reducedMotion ? "" : "animate-scroll-slow";

  return (
    <section aria-labelledby="gallery-heading" className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="gallery-heading" className="font-serif text-2xl font-bold text-primary sm:text-3xl">Life at Lords Care</h2>
        </div>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-primary px-4 py-2 text-xs font-semibold text-primary transition hover:bg-primary hover:text-white focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2"
        >
          {paused ? "Resume" : "Pause"} slideshow
        </button>
      </div>
      <div
        className="overflow-hidden rounded-lg border border-primary/20 bg-white"
        onMouseEnter={() => setInteractionPaused(true)}
        onMouseLeave={() => setInteractionPaused(false)}
        onFocus={() => setInteractionPaused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setInteractionPaused(false);
        }}
        onTouchStart={() => setInteractionPaused(true)}
        onTouchEnd={() => setInteractionPaused(false)}
      >
        <ul className={`flex w-max gap-3 p-3 ${animClass}`} style={{ animationPlayState: paused || interactionPaused || reducedMotion ? "paused" : "running" }}>
          {duplicated.map((item, idx) => (
            <li key={`${item.id}-${idx}`} className="relative h-40 w-64 shrink-0 overflow-hidden rounded-md sm:h-48 sm:w-80 bg-gray-200">
              <img src={item.imagePath} alt={item.caption} className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 bg-black/60 px-3 py-2 text-[11px] text-white">{item.caption}</div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}