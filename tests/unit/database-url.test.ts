import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { databaseUrl } from "../../src/lib/database-url.mjs";

test("A relative SQLite path is resolved in the prisma directory", () => {
  assert.equal(databaseUrl("file:./dev.db"), `file:${resolve("prisma", "dev.db")}`);
});

test("An absolute SQLite path remains unchanged", () => {
  // resolve returns an absolute path on every operating system (including a drive letter).
  const absolute = resolve("/data/certwatch.db");

  assert.equal(databaseUrl(`file:${absolute}`), `file:${absolute}`);
});

test("Non-SQLite URLs are rejected", () => {
  assert.throws(() => databaseUrl("postgresql://user@localhost/certwatch"), /local SQLite file/);
});

test('"file:" without a path is rejected', () => {
  assert.throws(() => databaseUrl("file:"), /local SQLite file/);
});
