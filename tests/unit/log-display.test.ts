import assert from "node:assert/strict";
import { test } from "node:test";
import { createTranslator } from "../../src/lib/i18n/translate";
import {
  formatLogActor,
  formatLogSource,
  formatLogTime,
  LOG_PAGE_SIZE,
  logPageCount,
  logPageHref,
} from "../../src/lib/log-display";

const NO_FILTER = { query: "", level: "", source: "" };
const DE = createTranslator("de");
const EN = createTranslator("en");

test("Page address contains search, filters and page number", () => {
  const href = logPageHref({ query: "example.com", level: "error", source: "manual" }, 3);

  assert.equal(href, "/logs?q=example.com&level=error&source=manual&page=3");
});

test("Special characters in the search are URL-encoded", () => {
  const href = logPageHref({ ...NO_FILTER, query: "a&b=c d" }, 1);
  const params = new URL(href, "http://localhost").searchParams;

  assert.equal(params.get("q"), "a&b=c d");
  assert.equal(params.get("page"), "1");
});

test("The page count is rounded up and never less than one", () => {
  assert.equal(logPageCount(0), 1);
  assert.equal(logPageCount(1), 1);
  assert.equal(logPageCount(LOG_PAGE_SIZE), 1);
  assert.equal(logPageCount(LOG_PAGE_SIZE + 1), 2);
});

test("The time appears in Swiss time regardless of the browser", () => {
  // 08:30 UTC is 09:30 in Zurich in winter.
  assert.match(formatLogTime("2026-01-15T08:30:15.000Z", DE), /09:30:15/);
});

test("The time stays in Swiss time in English as well", () => {
  assert.match(formatLogTime("2026-01-15T08:30:15.000Z", EN), /^15 Jan 2026, 09:30:15$/);
});

test("The source is translated; unknown values count as system", () => {
  assert.equal(formatLogSource("manual", DE), "Manuell");
  assert.equal(formatLogSource("scheduler", DE), "Scheduler");
  assert.equal(formatLogSource("system", DE), "System");
  assert.equal(formatLogSource("other", DE), "System");
  assert.equal(formatLogSource("manual", EN), "Manual");
});

const IP = "203.0.113.7";

test("The username takes precedence over the IP address", () => {
  const entry = { username: "anna", ipAddress: IP, source: "manual" };

  assert.equal(formatLogActor(entry, DE), "anna");
});

test("Without a user the IP address appears, for example for a failed sign-in", () => {
  const entry = { username: null, ipAddress: IP, source: "manual" };

  assert.equal(formatLogActor(entry, DE), IP);
});

test("A missing originator is only stated explicitly for manual actions", () => {
  const manual = { username: null, ipAddress: null, source: "manual" };
  const scheduler = { ...manual, source: "scheduler" };

  assert.equal(formatLogActor(manual, DE), "Benutzer nicht verfügbar");
  assert.equal(formatLogActor(manual, EN), "User not available");
  assert.equal(formatLogActor(scheduler, DE), "—");
});
