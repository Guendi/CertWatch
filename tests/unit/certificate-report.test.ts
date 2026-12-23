import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isExpiring,
  remainingLifetime,
  reportHtml,
  reportText,
} from "../../src/lib/certificate-report";
import { createTranslator } from "../../src/lib/i18n/translate";

// Fixed reference time: results do not depend on the date of the test run.
const NOW = Date.UTC(2026, 9, 1, 12, 0);
const DAY = 86_400_000;

/** Creates a report row; the default is a valid, checked certificate. */
function reportDomain(
  overrides: Partial<Parameters<typeof reportHtml>[0][number]> = {},
): Parameters<typeof reportHtml>[0][number] {
  return {
    hostname: "example.com",
    groupName: null,
    validUntil: new Date(NOW + 90 * DAY),
    checkedAt: new Date(NOW),
    error: null,
    ...overrides,
  };
}

test("Remaining validity uses the plural from the second day", () => {
  assert.equal(remainingLifetime(new Date(NOW + 2 * DAY), NOW), "2 days");
});

test("Partial remaining days are rounded up", () => {
  assert.equal(remainingLifetime(new Date(NOW + DAY + 1), NOW), "2 days");
  assert.equal(remainingLifetime(new Date(NOW + DAY), NOW), "1 day");
});

test("Less than one day after expiry counts as expired today", () => {
  assert.equal(remainingLifetime(new Date(NOW - DAY + 1), NOW), "Expired today");
});

test("Certificates expired for several days state the days in the plural", () => {
  assert.equal(remainingLifetime(new Date(NOW - 3 * DAY), NOW), "Expired 3 days ago");
});

test("A warning threshold of 0 days warns only about certificates that have already expired", () => {
  assert.equal(isExpiring(new Date(NOW), 0, NOW), false);
  assert.equal(isExpiring(new Date(NOW - 1), 0, NOW), true);
});

test("HTML report escapes hostname and error message against script injection", () => {
  const domain = reportDomain({
    hostname: '<img src=x onerror="alert(1)">',
    error: "<script>alert('x')</script> & more",
  });

  const html = reportHtml([domain], { now: NOW });

  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  assert.match(html, /&lt;script&gt;alert\(&#39;x&#39;\)&lt;\/script&gt; &amp; more/);
});

test("HTML report escapes group name and title", () => {
  const domain = reportDomain({ groupName: "<b>Customers</b>" });

  const html = reportHtml([domain], { now: NOW, title: "<i>Title</i>" });

  assert.match(html, /&lt;b&gt;Customers&lt;\/b&gt;/);
  assert.match(html, /&lt;i&gt;Title&lt;\/i&gt;/);
});

test('HTML report shows the status "Error" with its cause for errors', () => {
  const html = reportHtml([reportDomain({ error: "Unreachable" })], { now: NOW });

  assert.match(html, />Error: Unreachable</);
});

test("HTML report without domains shows a notice instead of a table", () => {
  const html = reportHtml([], { now: NOW });

  assert.match(html, /No domains available\./);
  assert.doesNotMatch(html, /<table/);
});

test("Report in German translates columns, status, remaining validity and date format", () => {
  const de = createTranslator("de");
  const domains = [
    reportDomain({ validUntil: new Date(NOW + 5 * DAY), groupName: "Kunden" }),
    reportDomain({ hostname: "down.example", validUntil: null, checkedAt: null }),
  ];

  const html = reportHtml(domains, { now: NOW, warningDays: 10, t: de });
  const text = reportText(domains, { now: NOW, t: de });

  assert.match(html, /<div lang="de"/);
  assert.match(html, />Restlaufzeit<\/th>/);
  assert.match(html, />Läuft bald ab</);
  assert.match(html, />Offen</);
  assert.match(html, /Automatisch erstellt von CertWatch\./);
  assert.match(
    text,
    /^example\.com\nAblauf: 06\.10\.2026\nLetzte Prüfung: 01\.10\.2026\nRestlaufzeit: 5 Tage/,
  );
  assert.match(text, /down\.example\nAblauf: Unbekannt\nLetzte Prüfung: Noch nicht geprüft/);
});

test("A stored English check error appears translated in the German report", () => {
  const domain = reportDomain({ error: "The TLS connection timed out." });

  const html = reportHtml([domain], { now: NOW, t: createTranslator("de") });

  assert.match(html, />Fehler: Zeitüberschreitung bei der TLS-Verbindung\.</);
});

test("Expired certificates state the days in German as well", () => {
  const de = createTranslator("de");

  assert.equal(remainingLifetime(new Date(NOW - 3 * DAY), NOW, de), "Seit 3 Tagen abgelaufen");
  assert.equal(remainingLifetime(new Date(NOW - DAY + 1), NOW, de), "Heute abgelaufen");
});
