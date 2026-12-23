"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Duration of the CSS exit animation (`.presence[data-exiting]` in globals.css). */
const EXIT_DURATION_MS = 180;

export interface PresenceProps {
  /** `null`, `false` or `undefined` fade out the content shown last. */
  children: ReactNode;
}

/** Keeps dialogs and toasts in the DOM until their CSS exit animation has finished. */
export function Presence({ children }: PresenceProps) {
  const [retained, setRetained] = useState(children);
  const present = children !== null && children !== false && children !== undefined;

  useEffect(() => {
    if (present) {
      setRetained(children);
      return;
    }
    // With reduced motion there is no animation to wait for.
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : EXIT_DURATION_MS;
    const timer = window.setTimeout(() => setRetained(null), delay);
    return () => window.clearTimeout(timer);
  }, [children, present]);

  return (
    <div className="presence" data-exiting={!present}>
      {present ? children : retained}
    </div>
  );
}
