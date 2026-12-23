"use client";

import { createContext, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/locales";
import { createTranslator, storageTranslator, type Translator } from "@/lib/i18n/translate";

/** Interface translator; without a provider (e.g. parts rendered in isolation), English applies. */
export const I18nContext = createContext<Translator>(storageTranslator);

export interface I18nProviderProps {
  /** Language read from the cookie by the server. */
  locale: Locale;
  children: ReactNode;
}

/**
 * Provides client components with the translator. Only the language is passed because functions
 * cannot be serialized from the server to the browser.
 */
export function I18nProvider({ locale, children }: I18nProviderProps) {
  return <I18nContext value={createTranslator(locale)}>{children}</I18nContext>;
}
