"use client";

import { useTransition } from "react";
import { changeLocale } from "@/app/locale-actions";
import type { Locale } from "@/lib/i18n/locales";

/** Changes the language via the server, which re-renders all pages in the new language. */
export function useLocaleChange() {
  const [pending, startTransition] = useTransition();

  /** Saves the selection; the current page is refreshed without a full reload. */
  function change(locale: Locale) {
    startTransition(() => changeLocale(locale));
  }

  return { pending, change };
}
