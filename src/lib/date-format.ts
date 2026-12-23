import { DEFAULT_LOCALE, INTL_LOCALES } from "./i18n/locales";

/** Milliseconds per calendar day (without daylight saving correction). */
export const MILLISECONDS_PER_DAY = 86_400_000;

/**
 * Formats the UTC calendar day of a point in time with two-digit day and month, e.g. DD/MM/YYYY for
 * "en-GB" (the default) or DD.MM.YYYY for "de-CH". Independent of the time zone of server and
 * browser, and therefore suitable for expiry dates stored as UTC midnight.
 */
export function formatUtcDay(date: Date, intlLocale = INTL_LOCALES[DEFAULT_LOCALE]) {
  return new Intl.DateTimeFormat(intlLocale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Whole days until a point in time (rounded up); negative if it has already passed. */
export function daysUntil(date: Date, now = Date.now()) {
  return Math.ceil((date.getTime() - now) / MILLISECONDS_PER_DAY);
}
