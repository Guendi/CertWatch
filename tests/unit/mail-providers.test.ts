import assert from "node:assert/strict";
import { test } from "node:test";
import { isConsentProvider, isMailProvider, MAIL_PROVIDERS } from "../../src/lib/mail-providers";

test("All known delivery methods are recognized as valid", () => {
  for (const provider of MAIL_PROVIDERS) assert.equal(isMailProvider(provider), true, provider);
});

test("Unknown delivery methods and other data types are rejected", () => {
  assert.equal(isMailProvider("microsoft"), false);
  assert.equal(isMailProvider("SMTP"), false);
  assert.equal(isMailProvider(""), false);
  assert.equal(isMailProvider(null), false);
  assert.equal(isMailProvider(["smtp"]), false);
});

test("Only Google and Microsoft need a sign-in in the browser", () => {
  assert.equal(isConsentProvider("google"), true);
  assert.equal(isConsentProvider("microsoft-user"), true);
  assert.equal(isConsentProvider("smtp"), false);
  assert.equal(isConsentProvider("unknown"), false);
  assert.equal(isConsentProvider(undefined), false);
});
