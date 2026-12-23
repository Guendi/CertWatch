import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import {
  deleteGroupMovingDomains,
  insertGroup,
  listGroupSummaries,
  renameGroupWithDomains,
} from "../../src/lib/data/groups";
import { AppError } from "../../src/lib/i18n/app-error";
import { callArgument, replaceMethod } from "./db-mock";

/** Condition and data of a Prisma call, as far as the tests check them. */
interface PrismaCall {
  where: Record<string, unknown>;
  data: Record<string, unknown>;
}

/**
 * Runs transactions directly on `db`, whose methods the test has replaced. This way the steps
 * inside the transaction can be checked without a database.
 */
function runTransactionsDirectly(t: TestContext) {
  replaceMethod(t, db, "$transaction", (async (work: (tx: typeof db) => Promise<unknown>) =>
    work(db)) as never);
}

test('An existing group name is reported at the field "name"', async (t) => {
  replaceMethod(t, db.domainGroup, "findUnique", async () => ({ name: "Customers" }));
  const create = replaceMethod(t, db.domainGroup, "create", async () => ({}));

  await assert.rejects(insertGroup("Customers"), (error: unknown) => {
    assert.ok(error instanceof AppError);
    assert.equal(error.key, "group.exists");
    assert.equal(error.field, "name");
    return true;
  });
  assert.equal(create.mock.callCount(), 0);
});

test("Renaming moves the domains to the new name", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.domainGroup, "findUnique", async ({ where }: PrismaCall) =>
    where.name === "Old" ? { name: "Old" } : null,
  );
  replaceMethod(t, db.domainGroup, "create", async () => ({}));
  const remove = replaceMethod(t, db.domainGroup, "delete", async () => ({}));
  const move = replaceMethod(t, db.domain, "updateMany", async () => ({ count: 2 }));

  await renameGroupWithDomains("Old", "New");

  assert.deepEqual(callArgument<PrismaCall>(move), {
    where: { groupName: "Old" },
    data: { groupName: "New" },
  });
  assert.deepEqual(callArgument<PrismaCall>(remove).where, { name: "Old" });
});

test("Deleting without a target keeps the domains without a group and reports their number", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.domainGroup, "findUnique", async () => ({ name: "Old" }));
  const upsert = replaceMethod(t, db.domainGroup, "upsert", async () => ({}));
  replaceMethod(t, db.domainGroup, "delete", async () => ({}));
  const move = replaceMethod(t, db.domain, "updateMany", async () => ({ count: 3 }));

  assert.equal(await deleteGroupMovingDomains("Old", ""), 3);
  assert.deepEqual(callArgument<PrismaCall>(move).data, { groupName: null });
  assert.equal(upsert.mock.callCount(), 0);
});

test('A missing group is reported as "group.missing" when deleting', async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.domainGroup, "findUnique", async () => null);

  await assert.rejects(deleteGroupMovingDomains("Gone", ""), { key: "group.missing" });
});

test("The group overview states the number of domains per group", async (t) => {
  replaceMethod(t, db.domainGroup, "findMany", async () => [
    { name: "Customers", _count: { domains: 4 } },
  ]);

  assert.deepEqual(await listGroupSummaries(), [{ name: "Customers", domainCount: 4 }]);
});
