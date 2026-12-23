"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";

/** All elements that can be reached with Tab and are therefore kept inside the dialog. */
const FOCUSABLE_SELECTOR =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]';

/** Background that is blocked for mouse, keyboard and screen readers while a dialog is open. */
const BACKGROUND_ID = "dashboard-shell";

/** Fallback focus target if the triggering element no longer exists. */
const FALLBACK_FOCUS_ID = "domain-list";

export interface ModalProps {
  /** ID of the dialog heading; names the dialog for screen readers. */
  titleId: string;
  onClose: () => void;
  /** Prevents closing via Escape, background click and X button, e.g. during an action. */
  closeDisabled?: boolean;
  /** Explicit focus target after closing. */
  returnFocusId?: string;
  children: ReactNode;
}

/** Shared dialog frame with focus trap, Escape and background click. */
export function Modal({
  titleId,
  onClose,
  closeDisabled = false,
  returnFocusId,
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const t = useTranslation();
  // The value can change after opening (e.g. after a successful deletion) and is read
  // only on closing; hence a ref instead of an effect dependency.
  const returnFocusRef = useRef(returnFocusId);
  returnFocusRef.current = returnFocusId;

  useEffect(() => {
    const restore = lockBackground();
    focusInitialElement(dialogRef.current);
    return () => restore(returnFocusRef.current);
  }, []);

  /**
   * Keeps keyboard navigation inside the dialog and treats Escape as a close action. React passes
   * events of a dialog opened from here on to this one, which must not react to them.
   */
  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    event.stopPropagation();
    if (event.key === "Escape" && !closeDisabled) onClose();
    if (event.key === "Tab") trapTabFocus(event);
  }

  return (
    <div
      className="modal-backdrop fixed inset-0 z-5 flex items-center justify-center bg-[#18201c66] p-5"
      onClick={() => !closeDisabled && onClose()}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="modal-panel relative max-h-[calc(100dvh-40px)] w-110 max-w-full overflow-y-auto rounded-2xl bg-white p-8 shadow-[0_20px_80px_#13241630] outline-none mobile:p-6.5"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <button
          type="button"
          aria-label={t("common.close")}
          disabled={closeDisabled}
          onClick={onClose}
          className="absolute top-4.25 right-4.25 border-0 bg-transparent text-[#869187]"
        >
          <X size={20} />
        </button>
        {children}
      </section>
    </div>
  );
}

/**
 * Locks the background and page scrolling and remembers the previous focus. The returned function
 * restores the previous state and the focus; below a second dialog, the background stays locked.
 */
function lockBackground() {
  const previousFocus = document.activeElement as HTMLElement | null;
  const background = document.getElementById(BACKGROUND_ID);
  const previousOverflow = document.body.style.overflow;
  const wasInert = background?.inert ?? false;
  if (background) background.inert = true;
  document.body.style.overflow = "hidden";

  return (returnFocusId?: string) => {
    document.body.style.overflow = previousOverflow;
    if (background) background.inert = wasInert;
    // After closing, the focus returns to the triggering button.
    if (returnFocusId) document.getElementById(returnFocusId)?.focus();
    else if (previousFocus?.isConnected && !previousFocus.closest("[inert]")) previousFocus.focus();
    else document.getElementById(FALLBACK_FOCUS_ID)?.focus();
  };
}

/** Focuses the element marked with `data-autofocus` or, failing that, the dialog itself. */
function focusInitialElement(dialog: HTMLElement | null) {
  const initialFocus = dialog?.querySelector<HTMLElement>("[data-autofocus]") ?? dialog;
  initialFocus?.focus();
}

/** On Tab, jumps from the last to the first element (and the other way round with Shift). */
function trapTabFocus(event: KeyboardEvent<HTMLElement>) {
  const focusable = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  );
  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (!first) {
    event.preventDefault();
    return;
  }

  const active = document.activeElement;
  const isOnDialog = active === event.currentTarget;
  if (event.shiftKey && (active === first || isOnDialog)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || isOnDialog)) {
    event.preventDefault();
    first.focus();
  }
}
