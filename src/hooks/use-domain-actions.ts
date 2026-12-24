"use client";

import { useState, useTransition } from "react";
import { refreshDomains } from "@/app/actions";
import { useTranslation } from "./use-translation";

/** Checks domains from the list; success is reported through `onSuccess`, errors above the table. */
export function useDomainActions(onSuccess: (message: string) => void) {
  const t = useTranslation();
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  /** Without an ID, all domains are checked, otherwise only the selected one. */
  function refresh(id?: string) {
    setRefreshingId(id ?? null);
    setMessage("");
    startTransition(async () => {
      try {
        const result = await refreshDomains(id);
        if (result.success) onSuccess(result.success);
        setMessage(result.error ?? "");
      } catch {
        setMessage(t("domains.actionFailed"));
      }
    });
  }

  return { pending, refreshingId, message, refresh, clearMessage: () => setMessage("") };
}
