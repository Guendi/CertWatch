import { test } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import { createPermissionGroup, changePermissionGroup } from "../../src/lib/permission-groups";
import { describePermissions } from "../../src/lib/permission-summary";
import { storageTranslator } from "../../src/lib/i18n/translate";
import {
  PERMISSION_GROUP_NAME_MAX_LENGTH,
  permissionGroupSchema,
} from "../../src/lib/schemas/permission-group";
import { parseInput } from "../../src/lib/validation";
import { callArgument, replaceMethod } from "./db-mock";

/** Replaces saving and returns what the database receives. */
function mockCreate(t: Parameters<typeof replaceMethod>[0]) {
  return replaceMethod(
    t,
    db.permissionGroup,
    "create",
    async ({ data }: { data: { name: string; permissions: string } }) => ({
      id: "g1",
      _count: { users: 0 },
      ...data,
    }),
  );
}

function rejection(input: unknown) {
  try {
    parseInput(permissionGroupSchema, input);
  } catch (error) {
    const { key, field } = error as { key: string; field?: string };
    return { key, field };
  }
}

test("A group is stored with a trimmed name and sorted permissions", async (t) => {
  const create = mockCreate(t);

  const group = await createPermissionGroup({
    name: "  Auditors  ",
    permissions: ["logs.read", "domains.check", "logs.read"],
  });

  assert.deepEqual(callArgument<{ data: unknown }>(create).data, {
    name: "Auditors",
    permissions: "domains.check,logs.read",
  });
  assert.deepEqual(group.permissions, ["domains.check", "logs.read"]);
});

test("A name is required and limited in length", () => {
  assert.deepEqual(rejection({ name: "   ", permissions: [] }), {
    key: "permissionGroup.nameRequired",
    field: "name",
  });
  assert.deepEqual(
    rejection({ name: "x".repeat(PERMISSION_GROUP_NAME_MAX_LENGTH + 1), permissions: [] }),
    { key: "permissionGroup.nameTooLong", field: "name" },
  );
});

test("Control characters in the name are rejected", () => {
  assert.equal(
    rejection({ name: "line\ntwo", permissions: [] })?.key,
    "validation.controlCharacters",
  );
});

test("Unknown permissions are rejected, including user management", () => {
  assert.equal(
    rejection({ name: "Group", permissions: ["everything.allowed"] })?.key,
    "permissionGroup.permissionInvalid",
  );
  assert.equal(
    rejection({ name: "Group", permissions: ["users.manage"] })?.key,
    "permissionGroup.permissionInvalid",
  );
});

test("Changing requires the ID of the group", async () => {
  await assert.rejects(changePermissionGroup({ id: "", name: "Group", permissions: [] }), {
    field: "id",
  });
});

test('Without permissions the description is "Read only"', () => {
  assert.equal(describePermissions([], storageTranslator), "Read only");
  assert.equal(
    describePermissions(["logs.read", "domains.check"], storageTranslator),
    "Read logs, Check certificates",
  );
});
