import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generateSessionToken,
  hashSessionToken,
  SESSION_LIFETIME_MS,
  sessionExpiry,
} from "../../src/lib/session-token";

test("Every session token is new and long enough", () => {
  const first = generateSessionToken();

  assert.notEqual(first, generateSessionToken());
  assert.ok(first.length >= 43);
});

test("The stored hash is stable and does not reveal the token", () => {
  const token = generateSessionToken();
  const hash = hashSessionToken(token);

  assert.equal(hash, hashSessionToken(token));
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.ok(!hash.includes(token));
});

test("A session expires after the defined lifetime", () => {
  const start = Date.UTC(2026, 11, 6, 8, 0, 0);

  assert.equal(sessionExpiry(start).getTime(), start + SESSION_LIFETIME_MS);
});
