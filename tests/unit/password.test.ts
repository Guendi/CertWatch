import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../../src/lib/password";

test("A password is never stored as plaintext in the hash", async () => {
  const hash = await hashPassword("secret password 123");

  assert.ok(hash.startsWith("scrypt:v1:"));
  assert.ok(!hash.includes("secret"));
});

test("The correct password is accepted, a wrong one is rejected", async () => {
  const hash = await hashPassword("correct password 1");

  assert.equal(await verifyPassword("correct password 1", hash), true);
  assert.equal(await verifyPassword("wrong password 1", hash), false);
});

test("Equal passwords result in different hashes because of the salt", async () => {
  const [first, second] = await Promise.all([hashPassword("same"), hashPassword("same")]);

  assert.notEqual(first, second);
});

test("Spaces at the edges belong to the password", async () => {
  const hash = await hashPassword(" with edges ");

  assert.equal(await verifyPassword("with edges", hash), false);
});

test("Umlauts written differently count as the same password", async () => {
  const hash = await hashPassword("Grün-Passwort");

  assert.equal(await verifyPassword("Grün-Passwort", hash), true);
});

test("Damaged or foreign hashes result in false instead of an error", async () => {
  assert.equal(await verifyPassword("x", ""), false);
  assert.equal(await verifyPassword("x", "bcrypt:v1:1:2:3:4:5"), false);
  assert.equal(await verifyPassword("x", "scrypt:v1:abc:8:2:salt:key"), false);
});
