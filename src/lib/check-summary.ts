import type { ActionResult } from "@/types/settings";
import type { Translator } from "./i18n/translate";

/** The part of a checked domain that the message needs. */
export interface CheckedDomain {
  hostname: string;
  error: string | null;
}

/**
 * Message after a check in the interface. Certificate errors count as an error message so that they
 * do not appear as a green success notice; the domain row shows the exact cause.
 */
export function describeCheck(domains: CheckedDomain[], t: Translator): ActionResult {
  const failed = domains.filter((domain) => domain.error);
  if (domains.length === 1) {
    const { hostname } = domains[0];
    return failed.length
      ? { error: t("domains.checkedOneFailed", { hostname }) }
      : { success: t("domains.checkedOne", { hostname }) };
  }
  return failed.length
    ? { error: t("domains.checkedAllFailed", { count: failed.length, total: domains.length }) }
    : { success: t("domains.checkedAll", { count: domains.length }) };
}
