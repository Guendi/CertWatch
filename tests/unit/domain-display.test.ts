import assert from "node:assert/strict";
import { test } from "node:test";
import type { Domain } from "../../src/types/domain";
import {
  countDomainStatuses,
  filterDomains,
  getCertificateStatus,
  getRemainingDays,
} from "../../src/lib/domain-display";

// Fixed time: status boundaries stay reproducible regardless of test date and time zone.
const NOW = Date.parse("2026-09-28T12:00:00Z");
const DAY = 86_400_000;

/** Creates purely in-memory test data for the extracted display logic. */
function domainWithDays(days: number, overrides: Partial<Domain> = {}): Domain {
  return {
    id: "test-domain",
    hostname: "example.com",
    createdAt: new Date(NOW).toISOString(),
    checkedAt: new Date(NOW).toISOString(),
    validFrom: new Date(NOW - DAY).toISOString(),
    validUntil: new Date(NOW + days * DAY).toISOString(),
    issuer: "Test CA",
    trusted: true,
    error: null,
    ...overrides,
  };
}

test("expiry and 30-day warning preserve their exact boundaries", () => {
  assert.equal(getCertificateStatus(domainWithDays(31), NOW), "valid");
  assert.equal(getCertificateStatus(domainWithDays(30), NOW), "soon");
  assert.equal(getRemainingDays(domainWithDays(0.1), NOW), 1);
  assert.equal(getCertificateStatus(domainWithDays(0), NOW), "expired");
  assert.equal(getCertificateStatus(domainWithDays(-0.1), NOW), "expired");
});

test("untrusted, missing and not-yet-valid certificates remain errors", () => {
  assert.equal(getCertificateStatus(domainWithDays(60, { trusted: false }), NOW), "error");
  assert.equal(getCertificateStatus(domainWithDays(60, { validUntil: null }), NOW), "error");
  assert.equal(getRemainingDays(domainWithDays(60, { validUntil: null }), NOW), null);
  assert.equal(
    getCertificateStatus(domainWithDays(60, { validFrom: new Date(NOW + DAY).toISOString() }), NOW),
    "error",
  );
});

test("search, status filtering and sorting do not mutate the source list", () => {
  const domains = [
    domainWithDays(60, { hostname: "long.example.com" }),
    domainWithDays(5, { hostname: "short.example.com" }),
    domainWithDays(60, { hostname: "unknown.example.com", validUntil: null }),
  ];
  assert.deepEqual(
    filterDomains(domains, "EXAMPLE", "all", true, NOW).map((domain) => domain.hostname),
    ["short.example.com", "long.example.com", "unknown.example.com"],
  );
  assert.equal(domains[0].hostname, "long.example.com");
  assert.equal(filterDomains(domains, "", "soon", false, NOW).length, 1);
  assert.deepEqual(countDomainStatuses(domains, NOW), { valid: 1, soon: 1, expired: 0, error: 1 });
});
