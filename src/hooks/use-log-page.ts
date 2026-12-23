"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LogPageData } from "@/lib/log-query";
import { useTranslation } from "./use-translation";

/** How the browser history is updated on loading. */
export type HistoryMode = "push" | "replace" | "none";

/**
 * Loads log pages via `/api/logs` without re-rendering the whole page. A new request aborts the
 * previous one so that slow responses do not overwrite newer data. Going back or forward in the
 * browser loads the page of the respective URL.
 */
export function useLogPage(initial: LogPageData) {
  const [data, setData] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const t = useTranslation();

  /** Loads the log page of the given address and updates the URL. */
  const load = useCallback(
    async (href: string, history: HistoryMode) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      setPending(true);
      setError("");
      try {
        const url = new URL(href, window.location.origin);
        const response = await fetch("/api/logs" + url.search, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const next: LogPageData = await response.json();
        if (controller.signal.aborted) return;
        setData(next);
        // The server may limit the page (e.g. after a deletion); the URL shows the actual one.
        url.searchParams.set("page", String(next.page));
        updateHistory(url, history);
      } catch {
        if (!controller.signal.aborted) setError(t("logs.loadFailedRetry"));
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    },
    [t],
  );

  useEffect(() => {
    const onPopState = () => void load(window.location.href, "none");
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      request.current?.abort();
    };
  }, [load]);

  return { data, pending, error, load };
}

/** Writes the address as a new or replaced history entry. */
function updateHistory(url: URL, history: HistoryMode) {
  const path = url.pathname + url.search;
  if (history === "push") window.history.pushState(null, "", path);
  else if (history === "replace") window.history.replaceState(null, "", path);
}
