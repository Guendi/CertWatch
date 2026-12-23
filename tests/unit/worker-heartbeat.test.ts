import assert from "node:assert/strict";
import { test } from "node:test";
import { isHeartbeatFresh, WORKER_TIMEOUT_MS } from "../../src/lib/worker-heartbeat";

const NOW = Date.parse("2026-09-28T12:00:00Z");

/** Heartbeat written the given number of milliseconds before NOW. */
function heartbeatAgo(milliseconds: number) {
  return new Date(NOW - milliseconds);
}

test("A recent heartbeat counts as reachable", () => {
  assert.equal(isHeartbeatFresh(heartbeatAgo(10_000), NOW), true);
});

test("From the failure limit on the worker counts as unreachable", () => {
  assert.equal(isHeartbeatFresh(heartbeatAgo(WORKER_TIMEOUT_MS - 1), NOW), true);
  assert.equal(isHeartbeatFresh(heartbeatAgo(WORKER_TIMEOUT_MS), NOW), false);
});

test("Without a heartbeat the worker is unreachable", () => {
  assert.equal(isHeartbeatFresh(null, NOW), false);
  assert.equal(isHeartbeatFresh(undefined, NOW), false);
});
