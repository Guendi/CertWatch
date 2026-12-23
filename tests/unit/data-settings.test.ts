import { test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import {
  claimScheduledRun,
  clearSchedulerHeartbeat,
  loadLogRetentionDays,
  loadStoredSettings,
  publishSchedulerHeartbeat,
  recordSchedulerRun,
  restoreSettings,
  upsertSettings,
} from "../../src/lib/data/settings";
import { callArgument, replaceMethod } from "./db-mock";

const DUE = new Date("2026-10-01T06:00:00Z");
const NEXT = new Date("2026-10-02T06:00:00Z");

/** Condition and data of a Prisma call, as far as the tests check them. */
interface PrismaCall {
  where: Record<string, unknown>;
  data?: Record<string, unknown>;
  create?: Record<string, unknown>;
  update?: Record<string, unknown>;
}

test("All accesses address the settings singleton with ID 1", async (t) => {
  const find = replaceMethod(t, db.settings, "findUnique", async () => null);
  const upsert = replaceMethod(t, db.settings, "upsert", async () => ({}));

  await loadStoredSettings();
  await upsertSettings({ warningDays: 14 });

  assert.deepEqual(callArgument<PrismaCall>(find).where, { id: 1 });
  const saved = callArgument<PrismaCall>(upsert);
  assert.deepEqual(saved.where, { id: 1 });
  assert.deepEqual(saved.create, { warningDays: 14, id: 1, mailLocale: "en" });
  assert.deepEqual(saved.update, { warningDays: 14 });
});

test("Without stored settings the log retention is 0 days", async (t) => {
  replaceMethod(t, db.settings, "findUnique", async () => null);

  assert.equal(await loadLogRetentionDays(), 0);
});

test("A run only counts as reserved if the expected time was still stored", async (t) => {
  const updateMany = replaceMethod(t, db.settings, "updateMany", async () => ({ count: 1 }));

  assert.equal(await claimScheduledRun(DUE, NEXT), true);
  const claim = callArgument<PrismaCall>(updateMany);
  assert.deepEqual(claim.where, { id: 1, schedulerEnabled: true, nextRunAt: DUE });
  assert.deepEqual(claim.data, { nextRunAt: NEXT });

  updateMany.mock.mockImplementation(async () => ({ count: 0 }));
  assert.equal(await claimScheduledRun(DUE, NEXT), false);
});

test("The result of a scheduled run stores the time and resets the error", async (t) => {
  const update = replaceMethod(t, db.settings, "update", async () => ({}));

  await recordSchedulerRun(DUE, null);

  assert.deepEqual(callArgument<PrismaCall>(update).data, { lastRunAt: DUE, lastError: null });
});

test("Backup import resets the runtime status of the old installation", async (t) => {
  const upsert = replaceMethod(t, db.settings, "upsert", async () => ({}));

  await restoreSettings({ mailTo: "ops@example.com" }, NEXT);

  const restored = callArgument<PrismaCall>(upsert);
  assert.deepEqual(restored.create, {
    mailTo: "ops@example.com",
    id: 1,
    mailLocale: "en",
    nextRunAt: NEXT,
  });
  assert.deepEqual(restored.update, {
    mailTo: "ops@example.com",
    nextRunAt: NEXT,
    lastRunAt: null,
    lastError: null,
    schedulerHeartbeatAt: null,
    microsoftSecretWarnedAt: null,
  });
});

test("A new settings row gets English as email language, an existing row keeps its language", async (t) => {
  const upsert = replaceMethod(t, db.settings, "upsert", async () => ({}));

  await publishSchedulerHeartbeat(DUE);

  const heartbeat = callArgument<PrismaCall>(upsert);
  assert.equal(heartbeat.create?.mailLocale, "en");
  assert.deepEqual(heartbeat.update, { schedulerHeartbeatAt: DUE });
});

test("Heartbeat is published and removed on shutdown without an error for an empty database", async (t) => {
  const upsert = replaceMethod(t, db.settings, "upsert", async () => ({}));
  const updateMany = replaceMethod(t, db.settings, "updateMany", async () => ({ count: 0 }));

  await publishSchedulerHeartbeat(DUE);
  await clearSchedulerHeartbeat();

  assert.deepEqual(callArgument<PrismaCall>(upsert).create, {
    schedulerHeartbeatAt: DUE,
    id: 1,
    mailLocale: "en",
  });
  assert.deepEqual(callArgument<PrismaCall>(updateMany).data, { schedulerHeartbeatAt: null });
});
