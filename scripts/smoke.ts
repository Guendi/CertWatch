import "dotenv/config";
import assert from "node:assert/strict";
import { db } from "../src/lib/db";
import { inspectCertificate } from "../src/lib/certificates";

// Integration test: a real TLS connection and a complete SQLite write/read cycle.
let id: string | undefined;
try {
  const result = await inspectCertificate("example.com");
  assert.ok(result.validUntil, result.error ?? "Certificate missing");
  assert.equal(result.trusted, true, result.error ?? undefined);
  const domain = await db.domain.create({
    data: { hostname: `smoke-${Date.now()}.example.com`, ...result },
  });
  id = domain.id;
  const stored = await db.domain.findUniqueOrThrow({ where: { id } });
  assert.equal(stored.validUntil?.toISOString(), result.validUntil.toISOString());
  assert.equal(stored.trusted, true);
  console.log("OK: fetched a real TLS certificate and saved and read it in SQLite with Prisma.");
} finally {
  // Even if assertions fail, a test entry that was already created is removed.
  if (id) await db.domain.delete({ where: { id } });
  await db.$disconnect();
}
