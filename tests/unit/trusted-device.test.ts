import assert from "node:assert/strict";
import { test } from "node:test";
import { createDeviceToken, reserveDeviceAttempt } from "../../src/lib/trusted-device";

const ANNA = { id: "u1", passwordHash: "scrypt:v1:anna" };
const NOW = Date.parse("2026-12-23T10:00:00.000Z");
const MINUTE = 60_000;

test("A trusted device applies only to its account and the current password of that account", () => {
  const token = createDeviceToken(ANNA);

  assert.equal(reserveDeviceAttempt(token, ANNA, NOW), true);
  assert.equal(reserveDeviceAttempt(token, { ...ANNA, id: "u2" }, NOW), false);
  assert.equal(reserveDeviceAttempt(token, { ...ANNA, passwordHash: "new" }, NOW), false);
});

test("Missing, incomplete and modified cookies are not valid", () => {
  const token = createDeviceToken(ANNA);

  for (const invalid of [undefined, "", "x", "x.y", `x${token}`, token.split(".")[0] + "."])
    assert.equal(reserveDeviceAttempt(invalid, ANNA, NOW), false, String(invalid));
});

test("After ten attempts in 15 minutes the device no longer counts as trusted, afterwards it does again", () => {
  const token = createDeviceToken(ANNA);
  for (let attempt = 0; attempt < 10; attempt++) reserveDeviceAttempt(token, ANNA, NOW);

  assert.equal(reserveDeviceAttempt(token, ANNA, NOW), false);
  assert.equal(reserveDeviceAttempt(token, ANNA, NOW + 15 * MINUTE), true);
});
