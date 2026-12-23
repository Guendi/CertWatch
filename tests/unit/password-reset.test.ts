import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import { db } from "../../src/lib/db";
import { MANUAL_LOCK_UNTIL } from "../../src/lib/login-lock";
import {
  createResetRequest,
  isPasswordResetAvailable,
  resetLink,
  resetPasswordWithToken,
  RESET_TOKEN_MINUTES,
  sendResetMail,
} from "../../src/lib/password-reset";
import { hashSessionToken } from "../../src/lib/session-token";
import { callArgument, mockAddressLookup, replaceMethod, runTransactionsDirectly } from "./db-mock";

const NOW = new Date("2026-12-06T10:00:00.000Z");
const MINUTE = 60_000;
const BASE_ADDRESS = "https://certwatch.example.ch";

/** Sets `APP_BASE_URL` for one test and restores the old value afterwards. */
function withBaseUrl(t: TestContext, value: string | undefined) {
  const previous = process.env.APP_BASE_URL;
  t.after(() => {
    if (previous === undefined) delete process.env.APP_BASE_URL;
    else process.env.APP_BASE_URL = previous;
  });
  if (value === undefined) delete process.env.APP_BASE_URL;
  else process.env.APP_BASE_URL = value;
}

/** Stored user as the sign-in finds it. */
function storedUser(overrides: Record<string, unknown> = {}) {
  return {
    id: "u1",
    username: "anna",
    email: "anna@example.ch",
    passwordHash: "scrypt:v1:old",
    lockedUntil: null,
    ...overrides,
  };
}

/** Replaces the accesses of `createResetRequest` and returns the write call for the token. */
function mockRequest(t: TestContext, user: object | null, lastRequest: Date | null = null) {
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "findFirst", async () => user);
  replaceMethod(t, db.passwordResetToken, "findFirst", async () =>
    lastRequest ? { createdAt: lastRequest } : null,
  );
  replaceMethod(t, db.passwordResetToken, "deleteMany", async () => ({ count: 0 }));
  return replaceMethod(t, db.passwordResetToken, "create", async () => ({}));
}

test("The link is built from APP_BASE_URL and carries the token as a parameter", (t) => {
  withBaseUrl(t, `${BASE_ADDRESS}/`);

  assert.equal(resetLink("abc-_123"), `${BASE_ADDRESS}/reset-password?token=abc-_123`);
});

test("Without a valid APP_BASE_URL there is no link, never one derived from the host", (t) => {
  withBaseUrl(t, undefined);
  assert.equal(resetLink("abc"), null);

  withBaseUrl(t, "not an address");
  assert.equal(resetLink("abc"), null);
});

test("Resetting is only possible with email delivery set up and a known address", async (t) => {
  const smtp = {
    mailProvider: "smtp",
    mailTo: "team@example.ch",
    smtpHost: "smtp.example.ch",
    mailFrom: "certwatch@example.ch",
    googleRefreshToken: "",
    microsoftRefreshToken: "",
  };
  const settings = replaceMethod(t, db.settings, "findUnique", async () => smtp);

  withBaseUrl(t, BASE_ADDRESS);
  assert.equal(await isPasswordResetAvailable(), true);

  withBaseUrl(t, undefined);
  assert.equal(await isPasswordResetAvailable(), false, "without APP_BASE_URL");

  withBaseUrl(t, BASE_ADDRESS);
  settings.mock.mockImplementation(async () => ({ ...smtp, smtpHost: "" }) as never);
  assert.equal(await isPasswordResetAvailable(), false, "without SMTP host");

  settings.mock.mockImplementation(async () => null as never);
  assert.equal(await isPasswordResetAvailable(), false, "without settings");
});

test("A request stores only the hash and returns the token for sending", async (t) => {
  const create = mockRequest(t, storedUser());

  const request = await createResetRequest({ identifier: " Anna@Example.CH " }, NOW);

  assert.ok(request);
  assert.equal(request.username, "anna");
  assert.equal(request.email, "anna@example.ch");
  const stored = callArgument<{ data: { tokenHash: string; expiresAt: Date; userId: string } }>(
    create,
  ).data;
  assert.equal(stored.tokenHash, hashSessionToken(request.token));
  assert.notEqual(stored.tokenHash, request.token);
  assert.equal(stored.expiresAt.getTime(), NOW.getTime() + RESET_TOKEN_MINUTES * MINUTE);
  assert.equal(stored.userId, "u1");
});

test("Unknown accounts result in no request and nothing in the database", async (t) => {
  const create = mockRequest(t, null);

  assert.equal(await createResetRequest({ identifier: "nobody" }, NOW), null);
  assert.equal(create.mock.callCount(), 0);
});

test("An account locked by the administrator receives no link", async (t) => {
  const create = mockRequest(t, storedUser({ lockedUntil: MANUAL_LOCK_UNTIL }));

  assert.equal(await createResetRequest({ identifier: "anna" }, NOW), null);
  assert.equal(create.mock.callCount(), 0);
});

test("No second link is created within two minutes, afterwards again", async (t) => {
  const last = new Date(NOW.getTime() - MINUTE);
  const create = mockRequest(t, storedUser(), last);

  assert.equal(await createResetRequest({ identifier: "anna" }, NOW), null);
  assert.equal(create.mock.callCount(), 0);

  const later = new Date(NOW.getTime() + MINUTE);
  assert.ok(await createResetRequest({ identifier: "anna" }, later));
  assert.equal(create.mock.callCount(), 1);
});

test("Without input the request is rejected at the field", async () => {
  await assert.rejects(createResetRequest({ identifier: "" }), {
    key: "auth.identifierRequired",
    field: "identifier",
  });
});

test("The new password is stored as a hash and the link is redeemed", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.passwordResetToken, "findUnique", async () => ({
    userId: "u1",
    user: { username: "anna", lockedUntil: null },
  }));
  const claim = replaceMethod(t, db.passwordResetToken, "deleteMany", async () => ({ count: 1 }));
  const update = replaceMethod(t, db.user, "update", async () => ({}));
  replaceMethod(t, db.session, "deleteMany", async () => ({ count: 1 }));
  const enteredPassword = "a new long password";

  const user = await resetPasswordWithToken(
    { token: "secret", password: enteredPassword, passwordConfirm: enteredPassword },
    NOW,
  );

  assert.equal(user.username, "anna");
  assert.equal(
    callArgument<{ where: { tokenHash: string } }>(claim).where.tokenHash,
    hashSessionToken("secret"),
  );
  const { passwordHash } = callArgument<{ data: { passwordHash: string } }>(update).data;
  assert.ok(passwordHash.startsWith("scrypt:v1:"));
  assert.ok(!passwordHash.includes(enteredPassword));
});

test("An invalid link is reported and changes no password", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.passwordResetToken, "findUnique", async () => null);
  const update = replaceMethod(t, db.user, "update", async () => ({}));
  const enteredPassword = "a new long password";

  await assert.rejects(
    resetPasswordWithToken({
      token: "wrong",
      password: enteredPassword,
      passwordConfirm: enteredPassword,
    }),
    { key: "passwordReset.invalidToken" },
  );

  assert.equal(update.mock.callCount(), 0);
});

test("A different repetition and an empty token are rejected before any data access", async (t) => {
  const find = replaceMethod(t, db.passwordResetToken, "findUnique", async () => null);
  const enteredPassword = "a new long password";

  await assert.rejects(
    resetPasswordWithToken({ token: "x", password: enteredPassword, passwordConfirm: "different" }),
    { key: "auth.passwordMismatch", field: "passwordConfirm" },
  );
  await assert.rejects(
    resetPasswordWithToken({
      token: "",
      password: enteredPassword,
      passwordConfirm: enteredPassword,
    }),
    { key: "passwordReset.invalidToken" },
  );

  assert.equal(find.mock.callCount(), 0);
});

test("Without APP_BASE_URL no mail is sent", async (t) => {
  withBaseUrl(t, undefined);
  replaceMethod(t, db.settings, "findUnique", async () => ({ mailLocale: "de" }));

  await assert.rejects(sendResetMail({ username: "anna", email: "anna@example.ch", token: "x" }), {
    key: "passwordReset.unavailable",
  });
});

test("The mail goes to the user's address and contains the link, not the hash", async (t) => {
  withBaseUrl(t, BASE_ADDRESS);
  replaceMethod(t, db.settings, "findUnique", async () => ({
    mailProvider: "smtp",
    mailLocale: "de",
    smtpHost: "smtp.example.ch",
    smtpPort: 587,
    smtpSecure: false,
    smtpUser: "",
    smtpPassword: "",
    mailFrom: "certwatch@example.ch",
    mailTo: "team@example.ch",
  }));
  mockAddressLookup(t);
  const sent: { to: string; subject: string; text: string }[] = [];
  replaceMethod(t, nodemailer, "createTransport", () => ({
    sendMail: async (mail: { to: string; subject: string; text: string }) => {
      sent.push(mail);
      return { accepted: [mail.to] };
    },
    close: () => undefined,
  }));

  await sendResetMail({ username: "anna", email: "anna@example.ch", token: "secret-token" });

  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "anna@example.ch");
  assert.ok(sent[0].text.includes(`${BASE_ADDRESS}/reset-password?token=secret-token`));
  assert.ok(sent[0].text.includes("anna"));
  assert.ok(sent[0].text.includes(`${RESET_TOKEN_MINUTES} Minuten`));
  assert.ok(!sent[0].text.includes(hashSessionToken("secret-token")));
});
