"use client";

import { useState, useTransition } from "react";
import type { MessageKey } from "@/lib/i18n/messages/en";
import type { ActionResult } from "@/types/settings";
import { useTranslation } from "./use-translation";

/** Actions of the settings pages: send the report or save the form. */
export type SettingsActionKind = "send" | "save";

const PROGRESS_KEYS: Record<SettingsActionKind, MessageKey> = {
  send: "report.progress",
  save: "settings.savingProgress",
};

/** Manages running actions, unsaved changes and their feedback. */
export function useSettingsActions() {
  const t = useTranslation();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [busyAction, setBusyAction] = useState<SettingsActionKind | null>(null);
  const [failed, setFailed] = useState(false);
  const [dirty, setDirty] = useState(false);

  /**
   * Runs an action and marks the form as clean only after a successful save. `onResult` receives
   * the result, e.g. to show field errors at the field; the feedback at the top then only points to
   * the highlighted fields.
   */
  function run(
    action: () => Promise<ActionResult>,
    kind: SettingsActionKind,
    onResult?: (result: ActionResult) => void,
  ) {
    setBusyAction(kind);
    setFailed(false);
    setMessage(t(PROGRESS_KEYS[kind]));
    startTransition(async () => {
      try {
        const result = await action();
        onResult?.(result);
        setFailed(!!result.error);
        setMessage(
          result.field ? t("validation.checkFields") : (result.error ?? result.success ?? ""),
        );
        if (!result.error && kind === "save") setDirty(false);
      } catch {
        setFailed(true);
        setMessage(t("settings.actionFailed"));
      } finally {
        setBusyAction(null);
      }
    });
  }

  /** Reports an error that is known before the server call (validation in the browser). */
  function reject(errorMessage: string) {
    setFailed(true);
    setMessage(errorMessage);
  }

  return {
    // Between the click and the start of the transition, the action already counts as running.
    pending: pending || busyAction !== null,
    message,
    busyAction,
    failed,
    dirty,
    setDirty,
    run,
    reject,
  };
}
