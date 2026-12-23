/** Serializable domain data for the server/browser boundary (dates as ISO text). */
export interface Domain {
  id: string;
  hostname: string;
  /** Name of the assigned group; null/missing means "No group". */
  groupName?: string | null;
  createdAt: string;
  /** Source of the last check ("manual" or "scheduler"); missing for older checks. */
  checkSource?: string | null;
  checkedAt: string | null;
  validFrom: string | null;
  validUntil: string | null;
  issuer: string | null;
  /** Chain and hostname were verified successfully. */
  trusted: boolean;
  error: string | null;
}

/** Feedback when adding or regrouping a domain. */
export interface DomainActionResult {
  success?: boolean;
  hostname?: string;
  /** Saved, but the first certificate check has not completed. */
  warning?: string;
  error?: string;
  /** Form field that `error` belongs to. */
  field?: string;
}

/** Derived certificate status of a domain. */
export type CertificateStatus = "valid" | "soon" | "expired" | "error";

/** List filter: all domains or a single status only. */
export type DomainFilter = "all" | CertificateStatus;

/** Number of domains per status. */
export type StatusCounts = Record<CertificateStatus, number>;
