import { test } from "node:test";
import assert from "node:assert/strict";
import {
  authorizationUrl,
  oauthRedirectUri,
  pkceChallenge,
  tokenError,
} from "../../src/lib/mail-oauth";
import { openFlowState, sealFlowState } from "../../src/lib/mail-oauth-flow";
import { apiFailure } from "../../src/lib/mail";
import { createTranslator } from "../../src/lib/i18n/translate";
import { defaultSettings } from "../../src/lib/settings-defaults";

// The key is only read when encrypting; a test key is enough if none is set.
process.env.SETTINGS_ENCRYPTION_KEY ??= "0".repeat(64);

const settings = {
  ...defaultSettings,
  id: 1,
  logRetentionDays: 0,
  nextRunAt: null,
  lastRunAt: null,
  lastError: null,
  schedulerHeartbeatAt: null,
  microsoftSecretWarnedAt: null,
  googleClientId: "client.apps.googleusercontent.com",
  microsoftTenantId: "consumers",
  microsoftClientId: "ms-client",
};

test("Sign-in URLs request only the permission to send and use state and PKCE", () => {
  const options = { redirectUri: "https://app.example/cb", state: "s1", verifier: "v".repeat(64) };
  const google = new URL(authorizationUrl(settings, "google", options));
  assert.equal(google.origin, "https://accounts.google.com");
  assert.match(google.searchParams.get("scope")!, /gmail\.send/);
  assert.doesNotMatch(google.searchParams.get("scope")!, /mail\.google\.com/);
  assert.equal(google.searchParams.get("access_type"), "offline");
  assert.equal(google.searchParams.get("state"), "s1");
  assert.equal(google.searchParams.get("code_challenge"), pkceChallenge(options.verifier));
  assert.equal(google.searchParams.get("code_challenge_method"), "S256");
  const microsoft = new URL(authorizationUrl(settings, "microsoft-user", options));
  assert.equal(microsoft.pathname, "/consumers/oauth2/v2.0/authorize");
  assert.match(microsoft.searchParams.get("scope")!, /offline_access/);
  assert.match(microsoft.searchParams.get("scope")!, /Mail\.Send/);
});

test("The flow cookie is encrypted and only valid with the matching state", () => {
  const cookie = sealFlowState({ provider: "google", state: "abc", verifier: "secret-verifier" });
  assert.doesNotMatch(cookie, /secret-verifier/);
  assert.equal(openFlowState(cookie, "abc")?.verifier, "secret-verifier");
  assert.equal(openFlowState(cookie, "abd"), null);
  assert.equal(openFlowState(cookie, null), null);
  assert.equal(openFlowState("manipulated", "abc"), null);
});

test("The redirect URI prefers APP_BASE_URL over proxy headers", (t) => {
  const previous = process.env.APP_BASE_URL;
  t.after(() => {
    if (previous === undefined) delete process.env.APP_BASE_URL;
    else process.env.APP_BASE_URL = previous;
  });
  const headers = new Headers({ host: "127.0.0.1:3000", "x-forwarded-proto": "https" });
  delete process.env.APP_BASE_URL;
  assert.equal(oauthRedirectUri(headers), "https://127.0.0.1:3000/api/mail-oauth/callback");
  process.env.APP_BASE_URL = "https://certwatch.example.ch/";
  assert.equal(oauthRedirectUri(headers), "https://certwatch.example.ch/api/mail-oauth/callback");
});

test("Provider errors are explained without foreign free text", () => {
  assert.match(tokenError("invalid_grant", "Google").message, /reconnect the account/);
  assert.match(tokenError("invalid_client", "Microsoft").message, /client secret/);
  assert.doesNotMatch(tokenError("<script>", "Google").message, /script/);
  assert.match(
    apiFailure("Microsoft Graph", 403, "ErrorAccessDenied").message,
    /ErrorAccessDenied/,
  );
  assert.doesNotMatch(apiFailure("Gmail", 400, "token=abc def").message, /token=/);
});

test("Provider errors can be translated into German with provider and error code", () => {
  const de = createTranslator("de");
  const error = apiFailure("Microsoft Graph", 403, "ErrorAccessDenied");

  assert.equal(
    de(error.key, error.params),
    "Microsoft Graph hat den Versand verweigert (ErrorAccessDenied). Berechtigung Mail.Send/gmail.send, Admin-Zustimmung, aktivierte API und Absender-Berechtigung prüfen.",
  );
});
