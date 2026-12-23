import type { Translator } from "./i18n/translate";

/** Entries per log page; applies to both the server query and the page navigation. */
export const LOG_PAGE_SIZE = 10;

/** Time zone in which log times are shown, independent of the browser. */
export const LOG_TIME_ZONE = "Europe/Zurich";

/** Filter values of the log view; empty strings mean "all". */
export interface LogFilter {
  query: string;
  level: string;
  source: string;
}

/** Address of a log page with filter; used for the browser history and the API request. */
export function logPageHref({ query, level, source }: LogFilter, page: number) {
  const params = new URLSearchParams({ q: query, level, source, page: String(page) });
  return `/logs?${params}`;
}

/** Number of pages; even without entries there is one (empty) page. */
export function logPageCount(count: number) {
  return Math.max(1, Math.ceil(count / LOG_PAGE_SIZE));
}

/** Formats an ISO timestamp with date and seconds in Swiss time. */
export function formatLogTime(iso: string, t: Translator) {
  return new Intl.DateTimeFormat(t.intlLocale, {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: LOG_TIME_ZONE,
  }).format(new Date(iso));
}

/** Display name of the log source; unknown sources count as system. */
export function formatLogSource(source: string, t: Translator) {
  if (source === "manual") return t("source.manual");
  if (source === "scheduler") return t("source.scheduler");
  return t("source.system");
}

/**
 * Displayed originator: the username, otherwise the IP address (e.g. for failed sign-ins that do
 * not have a user yet). Manual actions should have one of the two; if both are missing, this is
 * stated explicitly. Scheduler and system have neither.
 */
export function formatLogActor(
  entry: { username: string | null; ipAddress: string | null; source: string },
  t: Translator,
) {
  if (entry.username) return entry.username;
  if (entry.ipAddress) return entry.ipAddress;
  return entry.source === "manual" ? t("logs.ipUnavailable") : "—";
}
