"use client";

import { useEffect, useState } from "react";
import { updateView } from "@/lib/view-transition";
import type { Domain } from "@/types/domain";

/**
 * Applies new server results (after revalidatePath) within a view transition snapshot so that added
 * or removed rows appear animated.
 */
export function useSyncedDomains(serverDomains: Domain[]) {
  const [domains, setDomains] = useState(serverDomains);

  useEffect(() => {
    if (domains === serverDomains) return;
    let cancelled = false;
    // Start only after the current render so that the snapshot shows the old state.
    queueMicrotask(() => {
      if (!cancelled)
        updateView(() => {
          if (!cancelled) setDomains(serverDomains);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [serverDomains, domains]);

  return domains;
}
