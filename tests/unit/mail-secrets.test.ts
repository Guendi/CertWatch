import assert from "node:assert/strict";
import { test } from "node:test";
import {
  encryptMailSecret,
  encryptMailSecrets,
  exportMailSecret,
  readBackupSecret,
  readMailSecret,
  type MailSecrets,
} from "../../src/lib/mail-secrets";

// The key is only read when encrypting; never use real keys.
process.env.SETTINGS_ENCRYPTION_KEY ??= "0".repeat(64);

const LOGIN = { smtpHost: "smtp.example.com", smtpUser: "mailer" };

/** Stored credentials; tests override only what they need. */
function secrets(values: Partial<MailSecrets> = {}): MailSecrets {
  return {
    ...LOGIN,
    smtpPassword: "",
    googleClientSecret: "",
    googleRefreshToken: "",
    microsoftClientSecret: "",
    microsoftRefreshToken: "",
    ...values,
  };
}

test("The SMTP password is only readable with the server and user it applies to", () => {
  const smtpPassword = encryptMailSecret("smtpPassword", "secret", LOGIN);

  assert.equal(readMailSecret("smtpPassword", secrets({ smtpPassword })), "secret");
  for (const changed of [{ smtpHost: "evil.example" }, { smtpUser: "other" }])
    assert.throws(
      () => readMailSecret("smtpPassword", secrets({ smtpPassword, ...changed })),
      /cannot be decrypted/,
    );
});

test("A token cannot be used as an SMTP password", () => {
  const token = encryptMailSecret("googleRefreshToken", "token", LOGIN);

  assert.throws(
    () => readMailSecret("smtpPassword", secrets({ smtpPassword: token })),
    /cannot be decrypted/,
  );
});

test("A ciphertext copied into the password field is stored as ordinary text", () => {
  const token = encryptMailSecret("googleRefreshToken", "token", LOGIN);

  const saved = encryptMailSecrets({ ...LOGIN, smtpPassword: token });

  assert.equal(readMailSecret("smtpPassword", secrets(saved)), token);
});

test("Only secrets contained in the form are encrypted; empty ones stay empty", () => {
  const saved = encryptMailSecrets({ ...LOGIN, googleClientSecret: "" });

  assert.deepEqual(saved, { ...LOGIN, googleClientSecret: "" });
});

test("Tokens stay readable if only the SMTP server changes", () => {
  const microsoftRefreshToken = encryptMailSecret("microsoftRefreshToken", "token", LOGIN);

  const settings = secrets({ microsoftRefreshToken, smtpHost: "new.example.com" });

  assert.equal(readMailSecret("microsoftRefreshToken", settings), "token");
});

test("Export binds old plaintext to its field", () => {
  const smtpPassword = exportMailSecret("smtpPassword", secrets({ smtpPassword: "old" }));

  assert.equal(readBackupSecret("smtpPassword", secrets({ smtpPassword })), "old");
});

test("Export keeps ciphertexts that are not readable with the current key", () => {
  const smtpPassword = "enc:v2:aXY:dGFn:ZGF0YQ";

  assert.equal(exportMailSecret("smtpPassword", secrets({ smtpPassword })), smtpPassword);
});
