import type { CertificateStatus, Domain, DomainFilter, StatusCounts } from "@/types/domain";
import { MILLISECONDS_PER_DAY } from "./date-format";
import { DEFAULT_LOCALE } from "./i18n/locales";
import type { MessageKey } from "./i18n/messages/en";
import type { Translator } from "./i18n/translate";

/** Fixed limit of the status display; the warning email uses the configurable threshold. */
const EXPIRY_WARNING_DAYS = 30;

/** Translation key of the label for each certificate status. */
export const STATUS_LABEL_KEYS = {
  valid: "status.valid",
  soon: "status.soon",
  expired: "status.expired",
  error: "status.error",
} as const satisfies Record<CertificateStatus, MessageKey>;

const DOMAIN_FILTERS: readonly DomainFilter[] = ["all", "valid", "soon", "expired", "error"];

/** Reads the list filter from a URL parameter; unknown values show all domains. */
export function parseDomainFilter(value: unknown): DomainFilter {
  return DOMAIN_FILTERS.find((filter) => filter === value) ?? "all";
}

/** Link to the domain list with a preselected status filter. */
export function domainListHref(filter: DomainFilter) {
  return filter === "all" ? "/domains" : `/domains?filter=${filter}`;
}

/** Rounds partial remaining days up; without a certificate there is no number. */
export function getRemainingDays(domain: Domain, now = Date.now()): number | null {
  if (!domain.validUntil) return null;

  return Math.ceil((new Date(domain.validUntil).getTime() - now) / MILLISECONDS_PER_DAY);
}

/** Gives expiry and check errors priority over the warning threshold of 30 days. */
export function getCertificateStatus(domain: Domain, now = Date.now()): CertificateStatus {
  if (domain.validUntil && new Date(domain.validUntil).getTime() <= now) {
    return "expired";
  }

  const isNotYetValid = domain.validFrom && new Date(domain.validFrom).getTime() > now;
  if (!domain.trusted || domain.error || !domain.validUntil || isNotYetValid) {
    return "error";
  }

  return (getRemainingDays(domain, now) ?? 0) <= EXPIRY_WARNING_DAYS ? "soon" : "valid";
}

/** Formats a date in the regional format of the language or shows a placeholder. */
export function formatDate(value: string | null, t: Translator): string {
  if (!value) return "—";

  return new Intl.DateTimeFormat(t.intlLocale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

/** Determines all key figures in one pass with the same point in time. */
export function countDomainStatuses(domains: Domain[], now = Date.now()): StatusCounts {
  const counts: StatusCounts = { valid: 0, soon: 0, expired: 0, error: 0 };
  for (const domain of domains) {
    counts[getCertificateStatus(domain, now)] += 1;
  }
  return counts;
}

/** Filters a copy of the list and optionally sorts it by remaining lifetime. */
export function filterDomains(
  domains: Domain[],
  query: string,
  filter: DomainFilter,
  sortByExpiry: boolean,
  now = Date.now(),
): Domain[] {
  const visible = domains.filter((domain) => {
    const search = query.trim().toLowerCase();
    const matchesSearch =
      domain.hostname.includes(search) || !!domain.groupName?.toLowerCase().includes(search);
    const matchesStatus = filter === "all" || getCertificateStatus(domain, now) === filter;
    return matchesSearch && matchesStatus;
  });

  if (sortByExpiry) {
    // Unknown lifetimes go to the end; the original list stays unchanged.
    visible.sort(
      (first, second) =>
        (getRemainingDays(first, now) ?? Infinity) - (getRemainingDays(second, now) ?? Infinity),
    );
  }
  return visible;
}

/** Returns the latest stored check time from the ISO dates. */
export function getLastCheckedAt(domains: Domain[]): string | null {
  return domains.reduce<string | null>((latest, domain) => {
    return domain.checkedAt && (!latest || domain.checkedAt > latest) ? domain.checkedAt : latest;
  }, null);
}

/** Display name of the check source; older checks without a stored source are "unknown". */
export function formatCheckSource(source: string | null | undefined, t: Translator): string {
  if (source === "scheduler") return t("source.scheduler");
  if (source === "manual") return t("source.manual");
  return t("source.unknown");
}

/** Footer of the domain list: date, time and source of the last stored check. */
export function describeLastCheck(
  checkedAt: string | null,
  source: string | null | undefined,
  t: Translator,
): string {
  if (!checkedAt) return t("domains.lastCheckNone");
  const time = new Date(checkedAt).toLocaleTimeString(t.intlLocale, {
    hour: "2-digit",
    minute: "2-digit",
  });
  return t("domains.lastCheck", {
    date: formatDate(checkedAt, t),
    time,
    source: formatCheckSource(source, t),
  });
}

/** Domains of a group; the empty name stands for "No group". */
export interface DomainGroup {
  name: string;
  domains: Domain[];
}

/**
 * Groups domains by group name and keeps the order within the groups. Groups are sorted
 * alphabetically by the rules of the default language; "No group" comes last.
 */
export function groupDomains(domains: Domain[]): DomainGroup[] {
  const grouped = new Map<string, Domain[]>();
  for (const domain of domains) {
    const name = domain.groupName ?? "";
    grouped.set(name, [...(grouped.get(name) ?? []), domain]);
  }
  return [...grouped]
    .map(([name, entries]) => ({ name, domains: entries }))
    .sort((first, second) => {
      if (!first.name) return 1;
      if (!second.name) return -1;
      return first.name.localeCompare(second.name, DEFAULT_LOCALE);
    });
}
