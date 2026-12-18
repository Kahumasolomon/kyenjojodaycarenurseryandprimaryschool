"use client";

import { useEffect, useRef } from "react";

/**
 * Closes the surrounding native notification <details> when a notification
 * action is selected, when the user clicks outside it, or presses Escape.
 */
export default function NotificationDismissOnOpen() {
  const anchorRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const details = anchorRef.current?.closest("details");
    if (!details) return;

    const closeAfterAction = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("a, button, input[type='submit']")) {
        details.open = false;
      }
    };

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !details.contains(event.target)) {
        details.open = false;
      }
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && details.open) {
        details.open = false;
        details.querySelector("summary")?.focus();
      }
    };

    details.addEventListener("click", closeAfterAction);
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      details.removeEventListener("click", closeAfterAction);
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return <span ref={anchorRef} className="hidden" aria-hidden="true" />;
}
