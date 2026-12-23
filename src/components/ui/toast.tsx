"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { Presence } from "./presence";

/** Display duration while neither the mouse nor the keyboard focus is on the message. */
const TOAST_DURATION_MS = 6000;

export interface ToastMessage {
  /** New ID per message: restarts animation and timer even if the text is the same. */
  id: number;
  text: string;
}

export interface ToastProps {
  message: ToastMessage | null;
  onDismiss: () => void;
}

/** Success messages are read aloud; hover and keyboard focus pause the timer. */
export function Toast({ message, onDismiss }: ToastProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const t = useTranslation();

  // A new message always starts with a running timer.
  useEffect(() => {
    setHovered(false);
    setFocused(false);
  }, [message?.id]);

  useEffect(() => {
    if (!message || hovered || focused) return;
    const timer = window.setTimeout(onDismiss, TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [message, hovered, focused, onDismiss]);

  return (
    <div
      className="pointer-events-none fixed right-6 bottom-6 z-20 max-w-[calc(100vw-32px)] mobile:right-4 mobile:bottom-4"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <Presence>
        {message && (
          <div
            key={message.id}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocusCapture={() => setFocused(true)}
            onBlurCapture={() => setFocused(false)}
            className="toast-panel pointer-events-auto flex items-center gap-3 rounded-xl border border-solid border-[#285239] bg-[#355d46] px-4 py-3 text-[12px] font-medium text-white shadow-[0_8px_35px_#13241635]"
          >
            <CheckCircle2 size={20} className="shrink-0 text-[#c8efd3]" />
            <span>{message.text}</span>
            <button
              type="button"
              aria-label={t("toast.dismiss")}
              onClick={onDismiss}
              className="shrink-0 rounded border-0 bg-transparent p-1 text-white hover:bg-white/15 focus-visible:outline-white"
            >
              <X size={16} />
            </button>
          </div>
        )}
      </Presence>
    </div>
  );
}
