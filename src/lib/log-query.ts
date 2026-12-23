import "server-only";
import { countLogs, listLogs } from "./data/audit-log";
import { LOG_PAGE_SIZE } from "./log-display";

/** Allowed values of the source filter. */
const LOG_SOURCES = ["manual", "scheduler", "system"];
/** Upper limits protect the database from oversized search texts and page numbers. */
const MAX_QUERY_LENGTH = 200;
const MAX_PAGE = 1_000_000;

/** Raw values from URL parameters as Next.js provides them for searchParams. */
export type LogSearchParams = Record<string, string | string[] | undefined>;

/**
 * Loads one page of the audit log. All parameters are validated; unknown values are ignored and a
 * page number that is too high is limited to the last existing page.
 */
export async function getLogPage(params: LogSearchParams) {
  const level = params.level === "error" ? "error" : undefined;
  const source = LOG_SOURCES.includes(String(params.source)) ? String(params.source) : undefined;
  const query = typeof params.q === "string" ? params.q.slice(0, MAX_QUERY_LENGTH) : "";
  const filter = { level, source, query };

  const count = await countLogs(filter);
  const page = Math.min(requestedPage(params.page), Math.max(1, Math.ceil(count / LOG_PAGE_SIZE)));
  const entries = await listLogs(filter, {
    take: LOG_PAGE_SIZE,
    skip: (page - 1) * LOG_PAGE_SIZE,
  });
  return {
    entries: entries.map((entry) => ({ ...entry, createdAt: entry.createdAt.toISOString() })),
    count,
    page,
    query,
    level: level ?? "",
    source: source ?? "",
  };
}

/** Serializable result for page, API route and browser. */
export type LogPageData = Awaited<ReturnType<typeof getLogPage>>;

/** A single log entry with an ISO timestamp. */
export type LogEntryData = LogPageData["entries"][number];

/** Reads the requested page; invalid values result in page 1. */
function requestedPage(value: LogSearchParams[string]) {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, MAX_PAGE) : 1;
}
