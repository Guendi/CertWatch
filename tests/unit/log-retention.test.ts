import assert from "node:assert/strict";
import { test } from "node:test";
// The import only creates the Prisma client; retentionCutoff itself does not access the database.
import { retentionCutoff } from "../../src/lib/log-retention";

const NOW = new Date("2026-10-01T12:00:00Z");

test("0 days disable automatic deletion", () => {
  assert.equal(retentionCutoff(0, NOW), null);
});

test("The cutoff date is exactly the given number of days before the reference time", () => {
  assert.deepEqual(retentionCutoff(7, NOW), new Date("2026-09-24T12:00:00Z"));
});

test("The maximum of 3650 days is allowed", () => {
  assert.deepEqual(retentionCutoff(3650, NOW), new Date(NOW.getTime() - 3650 * 86_400_000));
});

test("More than 3650 days are rejected", () => {
  assert.throws(() => retentionCutoff(3651, NOW), /0 to 3650 whole days/);
});

test("Negative days are rejected", () => {
  assert.throws(() => retentionCutoff(-1, NOW), /0 to 3650 whole days/);
});

test("Days that are not whole numbers are rejected", () => {
  assert.throws(() => retentionCutoff(1.5, NOW), /0 to 3650 whole days/);
  assert.throws(() => retentionCutoff(Number.NaN, NOW), /0 to 3650 whole days/);
});
