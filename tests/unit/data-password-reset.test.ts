import { test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import {
  consumeResetToken,
  isResetTokenValid,
  lastResetRequestAt,
  replaceResetToken,
} from "../../src/lib/data/password-reset";
import { MANUAL_LOCK_UNTIL } from "../../src/lib/login-lock";
import { callArgument, replaceMethod, runTransactionsDirectly } from "./db-mock";

const NOW = new Date("2026-12-06T10:00:00.000Z");
const MINUTE = 60_000;

/** Replaces the accesses of `consumeResetToken` and records the order of the writes. */
function mockConsumption(
  t: Parameters<typeof runTransactionsDirectly>[0],
  options: { found?: object | null; claimed?: number } = {},
) {
  const { found = { userId: "u1", user: { username: "anna", lockedUntil: null } }, claimed = 1 } =
    options;
  const order: string[] = [];
  runTransactionsDirectly(t);
  replaceMethod(t, db.passwordResetToken, "findUnique", async () => found);
  const deleteTokens = replaceMethod(
    t,
    db.passwordResetToken,
    "deleteMany",
    async ({ where }: { where: { tokenHash?: string } }) => {
      order.push(where.tokenHash ? "claim" : "remove-all");
      return { count: where.tokenHash ? claimed : 1 };
    },
  );
  const updateUser = replaceMethod(t, db.user, "update", async () => {
    order.push("password");
    return {};
  });
  const endSessions = replaceMethod(t, db.session, "deleteMany", async () => {
    order.push("sessions");
    return { count: 1 };
  });
  return { order, deleteTokens, updateUser, endSessions };
}

test("The last request of a user is the most recent one", async (t) => {
  const find = replaceMethod(t, db.passwordResetToken, "findFirst", async () => ({
    createdAt: NOW,
  }));

  const last = await lastResetRequestAt("u1");

  assert.equal(last?.getTime(), NOW.getTime());
  assert.deepEqual(callArgument<{ where: unknown }>(find).where, { userId: "u1" });
});

test("Without a previous request there is no time", async (t) => {
  replaceMethod(t, db.passwordResetToken, "findFirst", async () => null);

  assert.equal(await lastResetRequestAt("u1"), null);
});

test("A new token replaces earlier links of the user and cleans up expired ones", async (t) => {
  runTransactionsDirectly(t);
  const remove = replaceMethod(t, db.passwordResetToken, "deleteMany", async () => ({ count: 1 }));
  const create = replaceMethod(t, db.passwordResetToken, "create", async () => ({}));
  const until = new Date(NOW.getTime() + 60 * MINUTE);

  await replaceResetToken("u1", "hash", until, NOW);

  assert.deepEqual(callArgument<{ where: unknown }>(remove).where, {
    OR: [{ userId: "u1" }, { expiresAt: { lte: NOW } }],
  });
  assert.deepEqual(callArgument<{ data: unknown }>(create).data, {
    userId: "u1",
    tokenHash: "hash",
    expiresAt: until,
  });
});

test("A token is valid until it expires and then disappears", async (t) => {
  const valid = new Date(NOW.getTime() + MINUTE);
  const expired = new Date(NOW.getTime() - MINUTE);
  const expiries: (Date | null)[] = [valid, expired, null];
  replaceMethod(t, db.passwordResetToken, "findUnique", async () => {
    const expiresAt = expiries.shift();
    return expiresAt ? { expiresAt } : null;
  });

  assert.equal(await isResetTokenValid("a", NOW), true);
  assert.equal(await isResetTokenValid("b", NOW), false);
  assert.equal(await isResetTokenValid("c", NOW), false);
});

test("Redeeming first consumes the token, then sets the password and ends sessions", async (t) => {
  const { order, updateUser } = mockConsumption(t);

  const user = await consumeResetToken("hash", NOW, "scrypt:v1:new");

  assert.deepEqual(user, { username: "anna" });
  assert.deepEqual(order, ["claim", "password", "remove-all", "sessions"]);
  assert.deepEqual(callArgument<{ data: unknown }>(updateUser).data, {
    passwordHash: "scrypt:v1:new",
    failedLoginCount: 0,
    lockedUntil: null,
  });
});

test("A manual lock by the administrator survives a password reset", async (t) => {
  const manual = { userId: "u1", user: { username: "anna", lockedUntil: MANUAL_LOCK_UNTIL } };
  const { updateUser } = mockConsumption(t, { found: manual });

  await consumeResetToken("hash", NOW, "scrypt:v1:new");

  assert.deepEqual(callArgument<{ data: unknown }>(updateUser).data, {
    passwordHash: "scrypt:v1:new",
  });
});

test("An unknown token changes nothing", async (t) => {
  const { updateUser, endSessions } = mockConsumption(t, { found: null });

  assert.equal(await consumeResetToken("unknown", NOW, "scrypt:v1:new"), null);
  assert.equal(updateUser.mock.callCount(), 0);
  assert.equal(endSessions.mock.callCount(), 0);
});

test("An expired or already redeemed token changes nothing", async (t) => {
  const { updateUser, endSessions } = mockConsumption(t, { claimed: 0 });

  assert.equal(await consumeResetToken("old", NOW, "scrypt:v1:new"), null);
  assert.equal(updateUser.mock.callCount(), 0);
  assert.equal(endSessions.mock.callCount(), 0);
});
