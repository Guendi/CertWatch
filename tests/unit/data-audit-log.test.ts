import { test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import {
  countLogs,
  deleteLogEntries,
  deleteLogsBefore,
  insertLogEntry,
  listLogs,
} from "../../src/lib/data/audit-log";
import { callArgument, replaceMethod } from "./db-mock";

/** Condition of a Prisma call, as far as the tests check it. */
interface WhereCall {
  where: Record<string, unknown>;
}

const ENTRY = { level: "info", source: "system", event: "test.event", message: "Test" };

test("An entry with an event key is stored only once", async (t) => {
  const upsert = replaceMethod(t, db.auditLog, "upsert", async () => ({}));
  const create = replaceMethod(t, db.auditLog, "create", async () => ({}));

  await insertLogEntry({ ...ENTRY, eventKey: "scheduler.unavailable:never" });
  await insertLogEntry(ENTRY);

  assert.deepEqual(callArgument<WhereCall>(upsert).where, {
    eventKey: "scheduler.unavailable:never",
  });
  assert.equal(create.mock.callCount(), 1);
});

test("Free-text search covers domain, user, IP address, message and event name", async (t) => {
  const count = replaceMethod(t, db.auditLog, "count", async () => 0);

  await countLogs({ level: "error", query: "example" });

  assert.deepEqual(callArgument<WhereCall>(count).where, {
    level: "error",
    source: undefined,
    OR: [
      { hostname: { contains: "example" } },
      { username: { contains: "example" } },
      { ipAddress: { contains: "example" } },
      { message: { contains: "example" } },
      { event: { contains: "example" } },
    ],
  });
});

test("An empty filter counts all entries without a search condition", async (t) => {
  const count = replaceMethod(t, db.auditLog, "count", async () => 0);

  await countLogs();

  assert.deepEqual(callArgument<WhereCall>(count).where, { level: undefined, source: undefined });
});

test("Pages are sorted by time and ID in descending order", async (t) => {
  const findMany = replaceMethod(t, db.auditLog, "findMany", async () => []);

  await listLogs({}, { skip: 50, take: 25 });

  const call = callArgument<{ orderBy: unknown; skip: number; take: number }>(findMany);
  assert.deepEqual(call.orderBy, [{ createdAt: "desc" }, { id: "desc" }]);
  assert.equal(call.skip, 50);
  assert.equal(call.take, 25);
});

test("Without an ID all entries are deleted, with an ID only that one", async (t) => {
  const deleteMany = replaceMethod(t, db.auditLog, "deleteMany", async () => ({ count: 3 }));

  assert.equal(await deleteLogEntries(), 3);
  await deleteLogEntries("entry-1");

  assert.deepEqual(callArgument<WhereCall>(deleteMany, 0).where, {});
  assert.deepEqual(callArgument<WhereCall>(deleteMany, 1).where, { id: "entry-1" });
});

test("Cleanup deletes only entries before the cutoff date", async (t) => {
  const deleteMany = replaceMethod(t, db.auditLog, "deleteMany", async () => ({ count: 0 }));
  const cutoff = new Date("2026-09-01T00:00:00Z");

  await deleteLogsBefore(cutoff);

  assert.deepEqual(callArgument<WhereCall>(deleteMany).where, { createdAt: { lt: cutoff } });
});
