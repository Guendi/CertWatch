import assert from "node:assert/strict";
import { test } from "node:test";
import type { Domain } from "../../src/types/domain";
import { describeLastCheck, formatCheckSource, groupDomains } from "../../src/lib/domain-display";
import { createTranslator } from "../../src/lib/i18n/translate";

const DE = createTranslator("de");
const EN = createTranslator("en");

/** Minimal domain for grouping tests; only hostname and group are relevant. */
function domain(hostname: string, groupName: string | null = null): Domain {
  return {
    id: hostname,
    hostname,
    groupName,
    createdAt: "2026-09-28T12:00:00.000Z",
    checkedAt: null,
    validFrom: null,
    validUntil: null,
    issuer: null,
    trusted: false,
    error: null,
  };
}

/** Returns the group names in display order. */
function groupNames(domains: Domain[]) {
  return groupDomains(domains).map((group) => group.name);
}

test('Groups appear alphabetically, "No group" always last', () => {
  const domains = [
    domain("a.example.com"),
    domain("b.example.com", "Zulu"),
    domain("c.example.com", "Alpha"),
  ];

  assert.deepEqual(groupNames(domains), ["Alpha", "Zulu", ""]);
});

test("Umlauts are sorted by their base letter", () => {
  const domains = [domain("a.example.com", "Zug"), domain("b.example.com", "Österreich")];

  assert.deepEqual(groupNames(domains), ["Österreich", "Zug"]);
});

test("The input order (e.g. sorting) is preserved within a group", () => {
  const domains = [
    domain("zeta.example.com", "Web"),
    domain("alpha.example.com", "Web"),
    domain("mid.example.com", "Web"),
  ];

  const [web] = groupDomains(domains);

  assert.deepEqual(
    web.domains.map((entry) => entry.hostname),
    ["zeta.example.com", "alpha.example.com", "mid.example.com"],
  );
});

test('A missing and an empty group name both end up in "No group"', () => {
  const withoutField = { ...domain("a.example.com"), groupName: undefined };
  const domains = [withoutField, domain("b.example.com", null)];

  const groups = groupDomains(domains);

  assert.equal(groups.length, 1);
  assert.equal(groups[0].name, "");
  assert.equal(groups[0].domains.length, 2);
});

test("An empty list results in no groups", () => {
  assert.deepEqual(groupDomains([]), []);
});

test("The check source is translated; an unknown or missing source remains recognizable", () => {
  assert.equal(formatCheckSource("scheduler", DE), "Scheduler");
  assert.equal(formatCheckSource("manual", DE), "Manuell");
  assert.equal(formatCheckSource(null, DE), "Quelle unbekannt");
  assert.equal(formatCheckSource(undefined, DE), "Quelle unbekannt");
  assert.equal(formatCheckSource("system", DE), "Quelle unbekannt");
});

test("The check source appears in English in the English interface", () => {
  assert.equal(formatCheckSource("manual", EN), "Manual");
  assert.equal(formatCheckSource(null, EN), "Unknown source");
});

test("Without a check the footer invites to the first check", () => {
  assert.equal(describeLastCheck(null, "manual", DE), "Bereit für deine erste Prüfung");
});

test("The last check states date, time and source", () => {
  const description = describeLastCheck("2026-09-28T12:00:00.000Z", "scheduler", DE);

  // The time depends on the local time zone; only the format is checked.
  assert.match(description, /^Zuletzt geprüft: 28\. Sept?\.? 2026, \d{2}:\d{2} · Scheduler$/);
});

test("The last check uses the English date format and text in English", () => {
  const description = describeLastCheck("2026-09-28T12:00:00.000Z", "manual", EN);

  assert.match(description, /^Last checked: 28 Sept? 2026, \d{2}:\d{2} · Manual$/);
});
