import { test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import { deleteOtherSessions, deleteUserSessions } from "../../src/lib/data/sessions";
import { callArgument, replaceMethod } from "./db-mock";

test("Other sessions of a user end, the current one remains", async (t) => {
  const remove = replaceMethod(t, db.session, "deleteMany", async () => ({ count: 2 }));

  await deleteOtherSessions("u1", "hash-of-the-current-session");

  assert.deepEqual(callArgument<{ where: unknown }>(remove).where, {
    userId: "u1",
    tokenHash: { not: "hash-of-the-current-session" },
  });
});

test("All sessions of a user end, those of other users do not", async (t) => {
  const remove = replaceMethod(t, db.session, "deleteMany", async () => ({ count: 3 }));

  await deleteUserSessions("u1");

  assert.deepEqual(callArgument<{ where: unknown }>(remove).where, { userId: "u1" });
});
