/** Supported interface languages; the first one is also the default language. */
export const LOCALES = ["en", "de"] as const;

export type Locale = (typeof LOCALES)[number];

/** Language used without a valid selection, and for logs and other stored texts. */
export const DEFAULT_LOCALE: Locale = "en";

/** Cookie with the selected language; contains no sensitive data. */
export const LOCALE_COOKIE = "certwatch_locale";

/** Lifetime of the language cookie (one year) so that the selection survives browser restarts. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Name of each language in that language itself so that every option stays readable. */
export const LOCALE_LABELS: Record<Locale, string> = {
  de: "Deutsch",
  en: "English",
};

/**
 * Regional formats for dates and numbers. Both use the order day-month-year and the 24-hour format;
 * de-CH stands for the Swiss notation, en-GB avoids the US order.
 */
export const INTL_LOCALES: Record<Locale, string> = {
  de: "de-CH",
  en: "en-GB",
};

/** Checks unknown values (cookie, form) for a supported language. */
export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Reads a language from a raw value; anything unknown results in the default language. */
export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
