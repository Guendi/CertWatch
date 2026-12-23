import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isLocked,
  isManualLock,
  lockEnd,
  LOGIN_LOCK_MINUTES,
  MANUAL_LOCK_UNTIL,
  MAX_LOGIN_ATTEMPTS,
} from "../../src/lib/login-lock";

const NOW = new Date("2026-12-06T10:00:00.000Z");

test("Three failed attempts are allowed before an account is locked", () => {
  assert.equal(MAX_LOGIN_ATTEMPTS, 3);
});

test("The lock ends after the defined duration", () => {
  assert.equal(lockEnd(NOW).getTime() - NOW.getTime(), LOGIN_LOCK_MINUTES * 60_000);
});

test("A lock applies until its end, not afterwards", () => {
  assert.equal(isLocked(new Date(NOW.getTime() + 1), NOW), true);
  assert.equal(isLocked(NOW, NOW), false);
  assert.equal(isLocked(new Date(NOW.getTime() - 1), NOW), false);
  assert.equal(isLocked(null, NOW), false);
});

test("A manual lock counts as a lock and differs from the automatic one", () => {
  assert.equal(isLocked(MANUAL_LOCK_UNTIL, NOW), true);
  assert.equal(isManualLock(MANUAL_LOCK_UNTIL), true);
  assert.equal(isManualLock(lockEnd(NOW)), false);
  assert.equal(isManualLock(null), false);
});
