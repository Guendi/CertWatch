"use client";

import { useState, useTransition } from "react";
import { refreshDomains } from "@/app/actions";
import { useTranslation } from "./use-translation";

/** Bundles server actions and the loading and error state of the domain list. */
export function useDomainActions() {
  const t = useTranslation();
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  /** Shared error handling for list actions; the message appears above the table. */
  function runAction(action: () => Promise<unknown>) {
    setMessage("");
    startTransition(async () => {
      try {
        await action();
      } catch (error) {
        setMessage(error instanceof Error ? error.message : t("domains.actionFailed"));
      }
    });
  }

  /** Without an ID, all domains are checked, otherwise only the selected one. */
  function refresh(id?: string) {
    setRefreshingId(id ?? null);
    runAction(() => refreshDomains(id));
  }

  return { pending, refreshingId, message, refresh, clearMessage: () => setMessage("") };
}
