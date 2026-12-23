import assert from "node:assert/strict";
import { test } from "node:test";
import { clientKey, createAttemptLimiter } from "../../src/lib/attempt-limit";

const NOW = Date.parse("2026-12-23T10:00:00.000Z");
const WINDOW = 60_000;

test("Attempts are allowed up to the limit, the first rejection is reported once", () => {
  const limiter = createAttemptLimiter(2, WINDOW);

  const outcomes = [1, 2, 3, 4].map(() => limiter.reserve("a", NOW));

  assert.deepEqual(outcomes, ["allowed", "allowed", "limitReached", "blocked"]);
});

test("Another client is not affected by the limit", () => {
  const limiter = createAttemptLimiter(1, WINDOW);
  limiter.reserve("a", NOW);
  limiter.reserve("a", NOW);

  assert.equal(limiter.reserve("b", NOW), "allowed");
});

test("Counting restarts once the time window has passed, not before", () => {
  const limiter = createAttemptLimiter(1, WINDOW);
  limiter.reserve("a", NOW);

  assert.equal(limiter.reserve("a", NOW + WINDOW - 1), "limitReached");
  assert.equal(limiter.reserve("a", NOW + WINDOW), "allowed");
});

test("A released attempt does not count", () => {
  const limiter = createAttemptLimiter(1, WINDOW);
  limiter.reserve("a", NOW);
  limiter.release("a");

  assert.equal(limiter.reserve("a", NOW), "allowed");
});

test("Releasing without a previous attempt changes nothing", () => {
  const limiter = createAttemptLimiter(1, WINDOW);
  limiter.release("a");

  assert.equal(limiter.reserve("a", NOW), "allowed");
  assert.equal(limiter.reserve("a", NOW), "limitReached");
});

test("With too many clients the oldest one is dropped, newer ones stay counted", () => {
  const limiter = createAttemptLimiter(1, WINDOW);
  for (let index = 0; index <= 10_000; index++) limiter.reserve(String(index), NOW);

  assert.equal(limiter.reserve("10000", NOW), "limitReached");
  assert.equal(limiter.reserve("0", NOW), "allowed");
});

test("IPv4 is counted per address, also in IPv6 notation", () => {
  assert.equal(clientKey("192.0.2.7"), "192.0.2.7");
  assert.equal(clientKey("::ffff:192.0.2.7"), "192.0.2.7");
});

test("IPv6 is counted per /64 network", () => {
  assert.equal(clientKey("2001:db8:1:2::1"), clientKey("2001:db8:1:2:ffff::9"));
  assert.notEqual(clientKey("2001:db8:1:2::1"), clientKey("2001:db8:1:3::1"));
});

test("Missing and invalid addresses share one counter", () => {
  assert.equal(clientKey(null), "unknown");
  assert.equal(clientKey("keine-ip"), "unknown");
});
