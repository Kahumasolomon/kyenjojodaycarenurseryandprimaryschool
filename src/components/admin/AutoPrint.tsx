"use client";

import { useEffect } from "react";

export default function AutoPrint() {
  useEffect(() => {
    // Small delay to ensure styles and logo are fully loaded
    const timer = setTimeout(() => {
      window.print();
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  return null;
}