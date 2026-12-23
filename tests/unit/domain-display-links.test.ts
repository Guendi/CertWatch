import assert from "node:assert/strict";
import { test } from "node:test";
import type { Domain } from "../../src/types/domain";
import {
  domainListHref,
  formatDate,
  getLastCheckedAt,
  parseDomainFilter,
} from "../../src/lib/domain-display";
import { createTranslator } from "../../src/lib/i18n/translate";

/** Creates a domain with the given check time; in-memory test data only. */
function domainCheckedAt(checkedAt: string | null): Domain {
  return {
    id: `domain-${checkedAt ?? "unchecked"}`,
    hostname: "example.com",
    createdAt: "2026-01-01T00:00:00.000Z",
    checkedAt,
    validFrom: null,
    validUntil: null,
    issuer: null,
    trusted: true,
    error: null,
  };
}

test("Known status filters from the URL are applied", () => {
  for (const filter of ["all", "valid", "soon", "expired", "error"] as const)
    assert.equal(parseDomainFilter(filter), filter);
});

test("Unknown or missing filters show all domains", () => {
  assert.equal(parseDomainFilter("bogus"), "all");
  assert.equal(parseDomainFilter(undefined), "all");
  // Search parameters set several times arrive as an array in Next.js.
  assert.equal(parseDomainFilter(["soon"]), "all");
});

test("A link without a filter leads to the unfiltered domain list", () => {
  assert.equal(domainListHref("all"), "/domains");
});

test("A link with a filter sets the search parameter", () => {
  assert.equal(domainListHref("expired"), "/domains?filter=expired");
});

test("A missing date is shown as a dash", () => {
  assert.equal(formatDate(null, createTranslator("de")), "—");
});

test("The last check is the most recent check time of all domains", () => {
  const domains = [
    domainCheckedAt("2026-09-01T08:00:00.000Z"),
    domainCheckedAt("2026-09-28T12:00:00.000Z"),
    domainCheckedAt(null),
    domainCheckedAt("2026-09-15T08:00:00.000Z"),
  ];

  assert.equal(getLastCheckedAt(domains), "2026-09-28T12:00:00.000Z");
});

test("Without checked domains there is no last check", () => {
  assert.equal(getLastCheckedAt([]), null);
  assert.equal(getLastCheckedAt([domainCheckedAt(null)]), null);
});
