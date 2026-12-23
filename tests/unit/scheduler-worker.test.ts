import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import Database from "better-sqlite3";

/** Builds an empty, fully migrated test database without domains or an SMTP recipient. */
function createWorkerDatabase() {
  const folder = mkdtempSync(join(tmpdir(), "certwatch-worker-"));
  const path = join(folder, "worker.db");
  const database = new Database(path);
  const migrations = resolve("prisma/migrations");
  for (const entry of readdirSync(migrations, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name))) {
    database.exec(readFileSync(join(migrations, entry.name, "migration.sql"), "utf8"));
  }
  return { database, folder, path };
}

test("The worker deletes only expired logs, even with the scheduler disabled; 0 keeps everything", () => {
  const { database, folder, path } = createWorkerDatabase();
  try {
    database
      .prepare("INSERT INTO Settings (id, schedulerEnabled, logRetentionDays) VALUES (1, 0, 7)")
      .run();
    const insert = database.prepare(
      "INSERT INTO AuditLog (id, createdAt, level, source, event, message) VALUES (?, ?, 'info', 'system', 'test', 'test')",
    );
    insert.run("expired", Date.now() - 8 * 86400000);
    insert.run("recent", Date.now() - 6 * 86400000);
    const run = () =>
      execFileSync(process.execPath, ["--import", "tsx", "scripts/scheduler.ts", "--once"], {
        env: { ...process.env, DATABASE_URL: `file:${path}` },
        timeout: 20000,
        stdio: "pipe",
      });
    run();
    assert.equal(database.prepare("SELECT id FROM AuditLog WHERE id = 'expired'").get(), undefined);
    assert.ok(database.prepare("SELECT id FROM AuditLog WHERE id = 'recent'").get());
    database.prepare("UPDATE Settings SET logRetentionDays = 0 WHERE id = 1").run();
    insert.run("keep", Date.now() - 100 * 86400000);
    run();
    assert.ok(database.prepare("SELECT id FROM AuditLog WHERE id = 'keep'").get());
  } finally {
    database.close();
    for (const entry of readdirSync(folder)) rmSync(join(folder, entry));
    rmdirSync(folder);
  }
});

test("A standalone worker catches up on a due run without a page view", () => {
  const { database, folder, path } = createWorkerDatabase();
  try {
    const due = Date.now() - 60000;
    database
      .prepare("INSERT INTO Settings (id, schedulerEnabled, nextRunAt) VALUES (1, 1, ?)")
      .run(due);
    // Loopback is rejected locally: a real check run without external connections.
    database
      .prepare("INSERT INTO Domain (id, hostname, createdAt) VALUES (?, ?, ?)")
      .run("worker-domain", "localhost", Date.now());
    execFileSync(process.execPath, ["--import", "tsx", "scripts/scheduler.ts", "--once"], {
      env: { ...process.env, DATABASE_URL: `file:${path}` },
      timeout: 20000,
      stdio: "pipe",
    });
    const result = database
      .prepare(
        "SELECT lastRunAt, nextRunAt, schedulerHeartbeatAt, lastError FROM Settings WHERE id = 1",
      )
      .get() as {
      lastRunAt: number;
      nextRunAt: number;
      schedulerHeartbeatAt: number;
      lastError: string | null;
    };
    assert.ok(result.lastRunAt > due);
    assert.ok(result.nextRunAt > result.lastRunAt);
    assert.ok(result.schedulerHeartbeatAt > due);
    assert.equal(result.lastError, null);
    const domain = database
      .prepare("SELECT checkedAt, error FROM Domain WHERE id = ?")
      .get("worker-domain") as { checkedAt: number; error: string };
    assert.ok(domain.checkedAt > due);
    assert.match(domain.error, /public/);

    const provenance = database
      .prepare("SELECT checkSource FROM Domain WHERE id = ?")
      .get("worker-domain") as { checkSource: string };
    assert.equal(provenance.checkSource, "scheduler");
    const log = database
      .prepare("SELECT level, source, message FROM AuditLog WHERE event = ? AND hostname = ?")
      .get("domain.checked", "localhost") as { level: string; source: string; message: string };
    assert.equal(log.source, "scheduler");
    assert.equal(log.level, "error");
    assert.match(log.message, /public/);

    // The same worker must not run a second time before the next calendar day.
    execFileSync(process.execPath, ["--import", "tsx", "scripts/scheduler.ts", "--once"], {
      env: { ...process.env, DATABASE_URL: `file:${path}` },
      timeout: 20000,
      stdio: "pipe",
    });
    assert.equal(
      (
        database.prepare("SELECT lastRunAt FROM Settings WHERE id = 1").get() as {
          lastRunAt: number;
        }
      ).lastRunAt,
      result.lastRunAt,
    );
  } finally {
    database.close();
    // Remove only the test files created by mkdtemp, no other directories.
    for (const entry of readdirSync(folder)) rmSync(join(folder, entry));
    rmdirSync(folder);
  }
});
