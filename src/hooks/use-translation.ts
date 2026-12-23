"use client";

import { useContext } from "react";
import { I18nContext } from "@/components/i18n/i18n-provider";

/** Translator of the currently selected language for client components. */
export function useTranslation() {
  return useContext(I18nContext);
}
