import { test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import { saveAvatar } from "../../src/lib/data/avatars";
import { replaceMethod } from "./db-mock";

const BYTES = new Uint8Array([1, 2, 3]);

test("An account deleted in the meantime is reported when saving the picture", async (t) => {
  replaceMethod(t, db.userAvatar, "upsert", async () => {
    throw Object.assign(new Error("Foreign key constraint failed"), { code: "P2003" });
  });

  await assert.rejects(saveAvatar("gone", "image/png", BYTES), { key: "users.missing" });
});

test("Other database errors when saving the picture remain unchanged", async (t) => {
  const failure = new Error("Database unreachable");
  replaceMethod(t, db.userAvatar, "upsert", async () => {
    throw failure;
  });

  await assert.rejects(saveAvatar("u1", "image/png", BYTES), failure);
});
