import assert from "node:assert/strict";
import { createCipheriv, randomBytes } from "node:crypto";
import { test, type TestContext } from "node:test";
import {
  decryptSecret,
  decryptStoredSecret,
  encryptSecret,
  isEncryptedSecret,
} from "../../src/lib/secret-crypto";

// Fixed test keys (32 bytes each as 64 hex characters); never use real keys.
const KEY_A = "a1".repeat(32);
const KEY_B = "b2".repeat(32);
const CONTEXT = "test";

/** Ciphertext in the earlier format "enc:v1" without binding to a purpose. */
function legacySecret(value: string, key: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(key, "hex"), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const parts = [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url"));
  return ["enc:v1", ...parts].join(":");
}

/** Sets SETTINGS_ENCRYPTION_KEY for one test and restores the previous value afterwards. */
function useKey(t: TestContext, key: string | undefined) {
  const previous = process.env.SETTINGS_ENCRYPTION_KEY;
  t.after(() => {
    if (previous === undefined) delete process.env.SETTINGS_ENCRYPTION_KEY;
    else process.env.SETTINGS_ENCRYPTION_KEY = previous;
  });
  if (key === undefined) delete process.env.SETTINGS_ENCRYPTION_KEY;
  else process.env.SETTINGS_ENCRYPTION_KEY = key;
}

test("An encrypted secret can be decrypted again with the same key", (t) => {
  useKey(t, KEY_A);

  const encrypted = encryptSecret("secret-password", CONTEXT);

  assert.notEqual(encrypted, "secret-password");
  assert.match(encrypted, /^enc:v2:/);
  assert.equal(decryptSecret(encrypted, CONTEXT), "secret-password");
});

test("The same plaintext results in a different ciphertext each time thanks to a random IV", (t) => {
  useKey(t, KEY_A);

  const first = encryptSecret("secret", CONTEXT);
  const second = encryptSecret("secret", CONTEXT);

  assert.notEqual(first, second);
});

test("Empty values are neither encrypted nor decrypted", (t) => {
  // Without a key: empty values must not need the key in the first place.
  useKey(t, undefined);

  assert.equal(encryptSecret("", CONTEXT), "");
  assert.equal(decryptSecret("", CONTEXT), "");
});

test("Input that looks like a ciphertext is encrypted as well", (t) => {
  useKey(t, KEY_A);
  const encrypted = encryptSecret("secret", CONTEXT);

  const again = encryptSecret(encrypted, CONTEXT);

  assert.notEqual(again, encrypted);
  assert.equal(decryptSecret(again, CONTEXT), encrypted);
});

test("A ciphertext is only readable with the same purpose", (t) => {
  useKey(t, KEY_A);
  const encrypted = encryptSecret("secret", CONTEXT);

  assert.throws(() => decryptSecret(encrypted, "other"), /cannot be decrypted/);
});

test("A shortened authentication tag is rejected", (t) => {
  useKey(t, KEY_A);
  const parts = encryptSecret("secret", CONTEXT).split(":");
  parts[3] = Buffer.from(parts[3], "base64url").subarray(0, 4).toString("base64url");

  assert.throws(() => decryptSecret(parts.join(":"), CONTEXT), /cannot be decrypted/);
});

test("The earlier format and plaintext are only readable from the own database", (t) => {
  useKey(t, KEY_A);
  const legacy = legacySecret("secret", KEY_A);

  assert.equal(decryptStoredSecret(legacy, CONTEXT), "secret");
  assert.equal(decryptStoredSecret("old-plaintext", CONTEXT), "old-plaintext");
  for (const value of [legacy, "old-plaintext"])
    assert.throws(() => decryptSecret(value, CONTEXT), /invalid format/);
});

test("A wrong key leads to a clear English error message", (t) => {
  useKey(t, KEY_A);
  const encrypted = encryptSecret("secret", CONTEXT);

  process.env.SETTINGS_ENCRYPTION_KEY = KEY_B;

  assert.throws(
    () => decryptSecret(encrypted, CONTEXT),
    /cannot be decrypted with SETTINGS_ENCRYPTION_KEY/,
  );
});

test("An incomplete encrypted format is rejected as invalid", (t) => {
  useKey(t, KEY_A);

  assert.throws(() => decryptSecret("enc:v2:only-iv", CONTEXT), /invalid format/);
});

test("A missing key is reported when encrypting", (t) => {
  useKey(t, undefined);

  assert.throws(
    () => encryptSecret("secret", CONTEXT),
    /SETTINGS_ENCRYPTION_KEY is not configured/,
  );
});

test("A key of the wrong length is rejected", (t) => {
  useKey(t, "too-short");

  assert.throws(() => encryptSecret("secret", CONTEXT), /must be 32 bytes long/);
});

test("Format detection: prefix and empty value count as encrypted, plaintext does not", () => {
  assert.equal(isEncryptedSecret("enc:v1:iv:tag:data"), true);
  assert.equal(isEncryptedSecret("enc:v2:iv:tag:data"), true);
  // Empty values count as "stored securely" because there is nothing to protect.
  assert.equal(isEncryptedSecret(""), true);
  assert.equal(isEncryptedSecret("plaintext"), false);
});
