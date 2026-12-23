"use client";

import { flushSync } from "react-dom";

let activeTransition: ViewTransition | undefined;

/** Animate only the DOM update, never wait for network requests. */
export function updateView(update: () => void) {
  if (
    !document.startViewTransition ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    update();
    return;
  }
  activeTransition?.skipTransition();
  const transition = document.startViewTransition(() => flushSync(update));
  activeTransition = transition;
  // Skipped animations are normal, for example when filters change quickly.
  void transition.ready.catch(() => {});
  void transition.finished
    .catch(() => {})
    .finally(() => {
      if (activeTransition === transition) activeTransition = undefined;
    });
}
