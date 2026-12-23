import { test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import {
  createDomain,
  deleteDomainById,
  loadDomains,
  saveCheckResult,
  setDomainGroup,
} from "../../src/lib/data/domains";
import { callArgument, replaceMethod } from "./db-mock";

/** Condition and data of a Prisma call, as far as the tests check them. */
interface PrismaCall {
  where?: Record<string, unknown>;
  data: Record<string, unknown>;
}

test("A new domain creates a missing group too, without a group it stays ungrouped", async (t) => {
  const create = replaceMethod(t, db.domain, "create", async () => ({}));

  await createDomain("example.com", "Customers");
  await createDomain("other.example", null);

  assert.deepEqual(callArgument<PrismaCall>(create, 0).data, {
    hostname: "example.com",
    group: { connectOrCreate: { where: { name: "Customers" }, create: { name: "Customers" } } },
  });
  assert.deepEqual(callArgument<PrismaCall>(create, 1).data, { hostname: "other.example" });
});

test("An empty group name removes the assignment of a domain", async (t) => {
  const update = replaceMethod(t, db.domain, "update", async () => ({}));

  await setDomainGroup("domain-1", null);

  assert.deepEqual(callArgument<PrismaCall>(update).data, { group: { disconnect: true } });
});

test("Saving a check result and deleting do not fail for an already deleted domain", async (t) => {
  const updateMany = replaceMethod(t, db.domain, "updateMany", async () => ({ count: 0 }));
  const deleteMany = replaceMethod(t, db.domain, "deleteMany", async () => ({ count: 0 }));

  await saveCheckResult("domain-1", { trusted: true });
  await deleteDomainById("domain-1");

  assert.deepEqual(callArgument<PrismaCall>(updateMany).where, { id: "domain-1" });
  assert.deepEqual(callArgument<PrismaCall>(deleteMany).where, { id: "domain-1" });
});

test("Domains for the browser contain times as ISO text", async (t) => {
  const createdAt = new Date("2026-09-30T08:00:00Z");
  replaceMethod(t, db.domain, "findMany", async () => [
    { id: "domain-1", createdAt, checkedAt: null, validFrom: null, validUntil: createdAt },
  ]);

  const [domain] = await loadDomains();

  assert.equal(domain.createdAt, "2026-09-30T08:00:00.000Z");
  assert.equal(domain.checkedAt, null);
  assert.equal(domain.validUntil, "2026-09-30T08:00:00.000Z");
});
