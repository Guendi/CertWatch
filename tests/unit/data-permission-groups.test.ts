import { test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import {
  deletePermissionGroup,
  insertPermissionGroup,
  listPermissionGroups,
  updatePermissionGroup,
} from "../../src/lib/data/permission-groups";
import { callArgument, replaceMethod, runTransactionsDirectly } from "./db-mock";

/** Group row as Prisma returns it with the number of members. */
function groupRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "g1",
    name: "Auditors",
    permissions: "logs.read",
    _count: { users: 0 },
    ...overrides,
  };
}

function prismaError(code: string) {
  return Object.assign(new Error("Prisma"), { code });
}

test("The group list states the number of members per group", async (t) => {
  replaceMethod(t, db.permissionGroup, "findMany", async () => [
    groupRow({ _count: { users: 3 } }),
  ]);

  assert.deepEqual(await listPermissionGroups(), [
    { id: "g1", name: "Auditors", permissions: "logs.read", memberCount: 3 },
  ]);
});

test('A group name already taken is reported at the field "name"', async (t) => {
  replaceMethod(t, db.permissionGroup, "create", async () => {
    throw prismaError("P2002");
  });

  await assert.rejects(insertPermissionGroup("Auditors", ""), {
    key: "permissionGroup.nameExists",
    field: "name",
  });
});

test("Changing a missing group results in an application message", async (t) => {
  replaceMethod(t, db.permissionGroup, "update", async () => {
    throw prismaError("P2025");
  });

  await assert.rejects(updatePermissionGroup("gone", "New", ""), {
    key: "permissionGroup.missing",
  });
});

test("A group with members is not deleted", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.permissionGroup, "findUnique", async () =>
    groupRow({ _count: { users: 2 } }),
  );
  const remove = replaceMethod(t, db.permissionGroup, "delete", async () => ({}));

  await assert.rejects(deletePermissionGroup("g1"), {
    key: "permissionGroup.inUse",
    params: { count: 2 },
  });
  assert.equal(remove.mock.callCount(), 0);
});

test("A group without members is deleted", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.permissionGroup, "findUnique", async () => groupRow());
  const remove = replaceMethod(t, db.permissionGroup, "delete", async () => ({}));

  const group = await deletePermissionGroup("g1");

  assert.equal(group.name, "Auditors");
  assert.deepEqual(callArgument<{ where: unknown }>(remove).where, { id: "g1" });
});

test("Deleting a missing group is reported", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.permissionGroup, "findUnique", async () => null);

  await assert.rejects(deletePermissionGroup("gone"), { key: "permissionGroup.missing" });
});
