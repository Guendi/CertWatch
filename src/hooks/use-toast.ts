"use client";

import { useCallback, useRef, useState } from "react";
import type { ToastMessage } from "@/components/ui/toast";

/** Manages exactly one visible success message for the `Toast` component. */
export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const nextId = useRef(0);

  /** Shows a message; each one gets a new ID for animation and display duration. */
  const notify = useCallback((text: string) => {
    nextId.current += 1;
    setToast({ id: nextId.current, text });
  }, []);

  /** Stable reference so that the toast timer does not restart on every render. */
  const dismiss = useCallback(() => setToast(null), []);

  return { toast, notify, dismiss };
}
