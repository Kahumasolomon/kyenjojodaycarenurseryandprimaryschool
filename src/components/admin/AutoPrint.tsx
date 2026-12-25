"use client";

import { useEffect } from "react";

export default function AutoPrint() {
  useEffect(() => {
    let cancelled = false;
    let printed = false;

    const print = () => {
      if (cancelled || printed) return;
      printed = true;
      window.print();
    };

    // Prefer printing after the page and its fonts are ready, with a bounded
    // fallback so a slow or unavailable font request cannot block printing.
    const fallback = window.setTimeout(print, 2500);
    const handleLoad = () => {
      void (document.fonts?.ready ?? Promise.resolve()).then(print, print);
    };

    if (document.readyState === "complete") {
      handleLoad();
    } else {
      window.addEventListener("load", handleLoad, { once: true });
    }

    return () => {
      cancelled = true;
      window.clearTimeout(fallback);
      window.removeEventListener("load", handleLoad);
    };
  }, []);

  return null;
}
