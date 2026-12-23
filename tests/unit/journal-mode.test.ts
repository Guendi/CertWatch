import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import Database from "better-sqlite3";
import { applyJournalMode, journalMode } from "../../src/lib/journal-mode.mjs";

let directory: string;
before(() => {
  directory = mkdtempSync(join(tmpdir(), "certwatch-journal-"));
});
after(() => rmSync(directory, { recursive: true, force: true }));

/** Reads the mode through a new connection, as the web server and scheduler open it. */
function storedMode(path: string) {
  const database = new Database(path);
  try {
    return database.pragma("journal_mode", { simple: true });
  } finally {
    database.close();
  }
}

test("Without a value and with an empty value WAL applies", () => {
  assert.equal(journalMode(""), "wal");
  assert.equal(journalMode("  "), "wal");
});

test("Both modes are recognized regardless of case and spaces", () => {
  assert.equal(journalMode(" WAL "), "wal");
  assert.equal(journalMode("Delete"), "delete");
});

test("Unknown modes are rejected with a clear message", () => {
  assert.throws(() => journalMode("off"), /SQLITE_JOURNAL_MODE must be "wal" or "delete"/);
});

test("The mode is stored permanently and can be switched back without data loss", () => {
  const path = join(directory, "switch.db");
  applyJournalMode(path, "wal");
  const database = new Database(path);
  database.exec("CREATE TABLE Sample (value TEXT); INSERT INTO Sample VALUES ('kept')");
  database.close();
  assert.equal(storedMode(path), "wal");

  applyJournalMode(path, "delete");

  assert.equal(storedMode(path), "delete");
  const reopened = new Database(path);
  assert.deepEqual(reopened.prepare("SELECT value FROM Sample").all(), [{ value: "kept" }]);
  reopened.close();
});

test("A change rejected by SQLite is reported", () => {
  // In-memory databases do not support WAL.
  assert.throws(() => applyJournalMode(":memory:", "wal"), /still uses the journal mode "memory"/);
});
