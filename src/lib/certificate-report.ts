import { MILLISECONDS_PER_DAY } from "./date-format";
import type { MessageKey } from "./i18n/messages/en";
import { storageTranslator, translateStoredText, type Translator } from "./i18n/translate";

/** Fields of a domain that the report and the warning email need. */
export interface ReportDomain {
  hostname: string;
  groupName?: string | null;
  validUntil: Date | null;
  checkedAt: Date | null;
  error: string | null;
}

export interface ReportOptions {
  /** Fixed point in time for reproducible output, default: now. */
  now?: number;
  /** Number of days from which a certificate counts as "expiring soon" (default 30). */
  warningDays?: number;
  /** Subtitle in the header of the HTML email. */
  title?: string;
  /** Language of the email; defaults to the default language. */
  t?: Translator;
}

/** Status text and color of a report row. */
interface ReportStatus {
  label: string;
  color: string;
}

/** Columns of the report in display order; text and HTML report use the same names. */
const COLUMNS = {
  domain: "reportMail.column.domain",
  expiry: "reportMail.column.expiry",
  lastCheck: "reportMail.column.lastCheck",
  remaining: "reportMail.column.remaining",
  status: "reportMail.column.status",
  group: "reportMail.column.group",
} as const satisfies Record<string, MessageKey>;

/** Describes the remaining days as well as unknown and expired certificates. */
export function remainingLifetime(
  validUntil: Date | null,
  now = Date.now(),
  t: Translator = storageTranslator,
) {
  if (!validUntil) return t("reportMail.unknown");
  const difference = validUntil.getTime() - now;
  if (difference <= 0) {
    const days = Math.floor(-difference / MILLISECONDS_PER_DAY);
    return days === 0
      ? t("reportMail.expiredToday")
      : t("reportMail.expiredSince", { count: days });
  }
  return t("domains.remainingDays", { count: Math.ceil(difference / MILLISECONDS_PER_DAY) });
}

/**
 * Formats report dates consistently with two-digit day and month, independent of the server locale.
 */
export function formatReportDate(
  value: Date | null,
  fallback: string,
  t: Translator = storageTranslator,
) {
  if (!value) return fallback;
  return new Intl.DateTimeFormat(t.intlLocale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(value);
}

/** Detects certificates below the warning threshold, including expired ones. */
export function isExpiring(validUntil: Date | null, warningDays: number, now = Date.now()) {
  return validUntil !== null && validUntil.getTime() - now < warningDays * MILLISECONDS_PER_DAY;
}

/** Creates the plain text report with domain, expiry, check time and errors. */
export function reportText(domains: ReportDomain[], options: ReportOptions = {}) {
  const now = options.now ?? Date.now();
  const t = options.t ?? storageTranslator;
  if (!domains.length) return t("reportMail.empty");
  /** One line "Column: value". */
  const line = (key: MessageKey, value: string) => `${t(key)}: ${value}`;
  return domains
    .map((domain) =>
      [
        domain.hostname,
        line(COLUMNS.expiry, formatReportDate(domain.validUntil, t("reportMail.unknown"), t)),
        line(COLUMNS.lastCheck, formatReportDate(domain.checkedAt, t("domains.notChecked"), t)),
        line(COLUMNS.remaining, remainingLifetime(domain.validUntil, now, t)),
        line(COLUMNS.group, domain.groupName ?? ""),
        ...(domain.error
          ? [line("reportMail.column.error", translateStoredText(domain.error, t))]
          : []),
      ].join("\n"),
    )
    .join("\n\n");
}

/** Creates the responsive HTML report with a clear domain table. */
export function reportHtml(domains: ReportDomain[], options: ReportOptions = {}) {
  const now = options.now ?? Date.now();
  const warningDays = options.warningDays ?? 30;
  const t = options.t ?? storageTranslator;
  const rows = domains.map((domain) => reportRow(domain, warningDays, now, t)).join("");
  const headers = Object.values(COLUMNS)
    .map((key) => `<th style="padding:11px 12px">${escapeHtml(t(key))}</th>`)
    .join("");
  const body = domains.length
    ? `<div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="background:#f0f4f1;text-align:left">${headers}</tr></thead><tbody>${rows}</tbody></table></div>`
    : `<p style="margin:0 12px;color:#52605a">${escapeHtml(t("reportMail.empty"))}</p>`;
  // Inline styles because many mail clients do not support stylesheets.
  return `<div lang="${t.locale}" style="margin:0;background:#f7f8fa;padding:32px 16px;font-family:Arial,sans-serif;color:#242d2b"><div style="max-width:900px;margin:auto;background:#fff;border:1px solid #e9ecea;border-radius:12px;overflow:hidden"><div style="background:#47745b;padding:24px 26px;color:#fff"><div style="font-size:20px;font-weight:700">CertWatch</div><div style="margin-top:6px;font-size:13px;opacity:.9">${escapeHtml(options.title ?? t("reportMail.defaultTitle"))}</div></div><div style="padding:24px 14px"><h1 style="margin:0 12px 18px;font-size:20px">${escapeHtml(t("reportMail.heading"))}</h1>${body}</div><div style="border-top:1px solid #e9ecea;padding:16px 26px;color:#8a9390;font-size:12px">${escapeHtml(t("reportMail.footer"))}</div></div></div>`;
}

/** One table row of the HTML report; all external texts are escaped. */
function reportRow(domain: ReportDomain, warningDays: number, now: number, t: Translator) {
  const cell = "padding:13px 12px;border-bottom:1px solid #e9ecea";
  const muted = `${cell};color:#52605a`;
  const status = reportStatus(domain, warningDays, now, t);
  const error = domain.error ? `: ${escapeHtml(translateStoredText(domain.error, t))}` : "";
  const date = (value: Date | null, fallback: string) =>
    escapeHtml(formatReportDate(value, fallback, t));
  return `<tr><td style="${cell};font-weight:600;color:#242d2b">${escapeHtml(domain.hostname)}</td><td style="${muted}">${date(domain.validUntil, t("reportMail.unknown"))}</td><td style="${muted}">${date(domain.checkedAt, t("domains.notChecked"))}</td><td style="${muted}">${escapeHtml(remainingLifetime(domain.validUntil, now, t))}</td><td style="${cell};font-weight:600;color:${status.color}">${escapeHtml(status.label)}${error}</td><td style="${muted}">${escapeHtml(domain.groupName ?? "")}</td></tr>`;
}

/** Errors and expiry take precedence over the warning threshold; unchecked domains are "open". */
function reportStatus(
  domain: ReportDomain,
  warningDays: number,
  now: number,
  t: Translator,
): ReportStatus {
  const expired = domain.validUntil !== null && domain.validUntil.getTime() <= now;
  if (domain.error) return { label: t("reportMail.status.error"), color: "#b84c43" };
  if (expired) return { label: t("status.expired"), color: "#b84c43" };
  if (isExpiring(domain.validUntil, warningDays, now))
    return { label: t("status.soon"), color: "#a87927" };
  if (domain.validUntil) return { label: t("status.valid"), color: "#47745b" };
  return { label: t("reportMail.status.open"), color: "#8a9390" };
}

/** Escapes HTML special characters so that domain and error texts cannot inject markup. */
function escapeHtml(value: string) {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ??
      character,
  );
}
