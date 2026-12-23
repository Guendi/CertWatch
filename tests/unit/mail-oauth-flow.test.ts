import assert from "node:assert/strict";
import { test } from "node:test";
import { createTranslator } from "../../src/lib/i18n/translate";
import { oauthNotice } from "../../src/lib/mail-oauth-flow";

const DE = createTranslator("de");
const EN = createTranslator("en");

test("A successful sign-in results in a green notice", () => {
  assert.deepEqual(oauthNotice("connected", DE), {
    message: "Konto verbunden. Zum Testen einen E-Mail-Bericht senden.",
    failed: false,
  });
});

test("A cancelled or failed sign-in is reported as an error", () => {
  for (const status of ["denied", "expired", "not-configured", "failed"])
    assert.equal(oauthNotice(status, DE)?.failed, true, status);
});

test("The notice appears in the interface language", () => {
  assert.equal(oauthNotice("denied", EN)?.message, "Sign-in cancelled or access denied.");
});

test("Inherited object keys such as toString do not count as a status", () => {
  for (const value of ["toString", "constructor", "__proto__", "hasOwnProperty"])
    assert.equal(oauthNotice(value, DE), null, value);
});

test("An unknown, missing or repeated parameter results in no notice", () => {
  assert.equal(oauthNotice("<script>", DE), null);
  assert.equal(oauthNotice(undefined, DE), null);
  // Search parameters set several times arrive as an array in Next.js.
  assert.equal(oauthNotice(["connected"], DE), null);
});
