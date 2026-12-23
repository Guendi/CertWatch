"use client";

import { useState, useTransition } from "react";
import { lockUserAccount, unlockUserAccount } from "@/app/users/actions";

/**
 * Locks or unlocks a user via the server actions. `pendingId` identifies the account whose call is
 * running so that only its button is disabled; `error` remains until the next attempt.
 */
export function useUserLock(onSuccess: (message: string) => void) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();

  function change(action: typeof lockUserAccount, id: string) {
    setError("");
    setPendingId(id);
    startTransition(async () => {
      const result = await action({ id });
      if (result.error) setError(result.error);
      else onSuccess(result.success ?? "");
      setPendingId(null);
    });
  }

  return {
    lock: (id: string) => change(lockUserAccount, id),
    unlock: (id: string) => change(unlockUserAccount, id),
    pendingId,
    error,
  };
}
