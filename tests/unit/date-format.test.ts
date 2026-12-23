import assert from "node:assert/strict";
import { test } from "node:test";
import { daysUntil, formatUtcDay, MILLISECONDS_PER_DAY } from "../../src/lib/date-format";

const NOW = Date.parse("2026-09-28T12:00:00Z");

test("Calendar day is formatted as DD/MM/YYYY with leading zeros", () => {
  assert.equal(formatUtcDay(new Date("2026-03-05T00:00:00Z")), "05/03/2026");
});

test("The UTC day is what counts, not the local time zone", () => {
  // 23:30 UTC is already the next day in Central Europe; the UTC day is shown anyway.
  assert.equal(formatUtcDay(new Date("2026-12-31T23:30:00Z")), "31/12/2026");
});

test("Partial days are rounded up", () => {
  assert.equal(daysUntil(new Date(NOW + 1), NOW), 1);
  assert.equal(daysUntil(new Date(NOW + MILLISECONDS_PER_DAY), NOW), 1);
  assert.equal(daysUntil(new Date(NOW + MILLISECONDS_PER_DAY + 1), NOW), 2);
});

test("Past times result in zero or negative days", () => {
  assert.equal(daysUntil(new Date(NOW), NOW), 0);
  assert.equal(daysUntil(new Date(NOW - 2 * MILLISECONDS_PER_DAY), NOW), -2);
});

test("Calendar day follows the regional format of the language", () => {
  assert.equal(formatUtcDay(new Date("2026-03-05T00:00:00Z"), "de-CH"), "05.03.2026");
});
