"use client";

import { useCallback, useState } from "react";

/**
 * Set of keys that can be switched on and off, e.g. collapsed groups of an accordion. Every change
 * creates a new set so that React detects the update.
 */
export function useToggleSet<T>() {
  const [items, setItems] = useState<ReadonlySet<T>>(() => new Set());

  /** Adds the key or removes it if it is already included. */
  const toggle = useCallback((item: T) => {
    setItems((current) => {
      const next = new Set(current);
      if (next.has(item)) next.delete(item);
      else next.add(item);
      return next;
    });
  }, []);

  return { has: (item: T) => items.has(item), toggle };
}
