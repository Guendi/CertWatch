import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import {
  clearLoginFailures,
  deleteUser,
  insertFirstUser,
  insertUser,
  listUsers,
  lockUserUntil,
  reserveLoginAttempt,
  updateUserAccess,
  updateUserEmail,
  updateUserPasswordHash,
} from "../../src/lib/data/users";
import { AppError } from "../../src/lib/i18n/app-error";
import { callArgument, replaceMethod, runTransactionsDirectly } from "./db-mock";

const NEW_USER = {
  username: "anna",
  email: "anna@example.ch",
  passwordHash: "scrypt:v1:hash",
  role: "user",
  groupId: null,
};

/** Prisma error "unique constraint violated" for the given column. */
function uniqueViolation(column: string) {
  return Object.assign(new Error("Unique constraint failed"), {
    code: "P2002",
    meta: { driverAdapterError: { cause: { constraint: { fields: [column] } } } },
  });
}

test('An email address already in use is reported at the field "email"', async (t) => {
  replaceMethod(t, db.user, "create", async () => {
    throw uniqueViolation("email");
  });

  await assert.rejects(insertUser(NEW_USER), (error: unknown) => {
    assert.ok(error instanceof AppError);
    assert.equal(error.key, "users.emailExists");
    assert.equal(error.field, "email");
    return true;
  });
});

test('A username already taken is reported at the field "username"', async (t) => {
  replaceMethod(t, db.user, "create", async () => {
    throw uniqueViolation("username");
  });

  await assert.rejects(insertUser(NEW_USER), {
    key: "users.usernameExists",
    field: "username",
  });
});

test("Other database errors remain unchanged", async (t) => {
  const failure = new Error("Database unreachable");
  replaceMethod(t, db.user, "create", async () => {
    throw failure;
  });

  await assert.rejects(insertUser(NEW_USER), failure);
});

test("The initial setup creates no account once a user exists", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "count", async () => 1);
  const create = replaceMethod(t, db.user, "create", async () => ({}));

  await assert.rejects(insertFirstUser(NEW_USER), { key: "setup.alreadyDone" });
  assert.equal(create.mock.callCount(), 0);
});

test("The initial setup creates the first account", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "count", async () => 0);
  const create = replaceMethod(t, db.user, "create", async () => ({ id: "u1" }));

  await insertFirstUser({ ...NEW_USER, role: "admin" });

  assert.equal(callArgument<{ data: { role: string } }>(create).data.role, "admin");
});

test("The last administrator cannot give up the role", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "findUnique", async () => ({ id: "u1", role: "admin" }));
  replaceMethod(t, db.user, "count", async () => 1);
  const update = replaceMethod(t, db.user, "update", async () => ({}));

  await assert.rejects(updateUserAccess("u1", "user", "g1"), {
    key: "users.lastAdmin",
    field: "role",
  });
  assert.equal(update.mock.callCount(), 0);
});

test("With several administrators one of them may become a user", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "findUnique", async () => ({ id: "u1", role: "admin" }));
  replaceMethod(t, db.user, "count", async () => 2);
  const update = replaceMethod(t, db.user, "update", async () => ({ id: "u1" }));

  await updateUserAccess("u1", "user", "g1");

  assert.deepEqual(callArgument<{ data: unknown }>(update).data, {
    role: "user",
    groupId: "g1",
  });
});

test('A group that does not exist is reported at the field "groupId"', async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "findUnique", async () => ({ id: "u1", role: "user" }));
  replaceMethod(t, db.user, "update", async () => {
    throw Object.assign(new Error("Foreign key constraint failed"), { code: "P2003" });
  });

  await assert.rejects(updateUserAccess("u1", "user", "gone"), {
    key: "users.groupInvalid",
    field: "groupId",
  });
});

test("The permissions of a user come from their group", async (t) => {
  replaceMethod(t, db.user, "findMany", async () => [
    {
      id: "u1",
      username: "anna",
      email: "anna@example.ch",
      role: "user",
      createdAt: new Date(0),
      lockedUntil: null,
      group: { id: "g1", name: "Auditors", permissions: "logs.read" },
    },
    {
      id: "u2",
      username: "boss",
      email: "boss@example.ch",
      role: "admin",
      createdAt: new Date(0),
      lockedUntil: null,
      group: null,
    },
  ]);

  const [anna, boss] = await listUsers();

  assert.equal(anna.groupName, "Auditors");
  assert.equal(anna.permissions, "logs.read");
  assert.equal(boss.groupId, null);
  assert.equal(boss.permissions, "");
});

test("An administrator belongs to no group and may do everything anyway", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "findUnique", async () => ({ id: "u2", role: "user" }));
  const update = replaceMethod(t, db.user, "update", async () => ({ id: "u2" }));

  await updateUserAccess("u2", "admin", "g1");

  assert.deepEqual(callArgument<{ data: unknown }>(update).data, {
    role: "admin",
    groupId: null,
  });
});

test("An attempt during an active lock is neither counted nor allowed", async (t) => {
  runTransactionsDirectly(t);
  const now = new Date("2026-12-06T10:00:00.000Z");
  replaceMethod(t, db.user, "findUnique", async () => ({
    failedLoginCount: 3,
    lockedUntil: new Date(now.getTime() + 1000),
  }));
  const update = replaceMethod(t, db.user, "update", async () => ({}));

  const attempt = await reserveLoginAttempt("u1", now, 3, new Date(now.getTime() + 60_000));

  assert.equal(attempt, null);
  assert.equal(update.mock.callCount(), 0);
});

test("An attempt for a user who no longer exists is not allowed", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "findUnique", async () => null);

  assert.equal(await reserveLoginAttempt("gone", new Date(), 3, new Date()), null);
});

test('Resetting a user who no longer exists is reported as "users.missing"', async (t) => {
  replaceMethod(t, db.user, "update", async () => {
    throw Object.assign(new Error("Record not found"), { code: "P2025" });
  });

  await assert.rejects(clearLoginFailures("gone"), { key: "users.missing" });
});

test("Locking sets only the end of the user's lock", async (t) => {
  const update = replaceMethod(t, db.user, "update", async () => ({ id: "u1" }));
  const until = new Date("2030-01-01T00:00:00.000Z");

  await lockUserUntil("u1", until);

  const { where, data } = callArgument<{ where: unknown; data: unknown }>(update);
  assert.deepEqual(where, { id: "u1" });
  assert.deepEqual(data, { lockedUntil: until });
});

test('Locking a user who no longer exists is reported as "users.missing"', async (t) => {
  replaceMethod(t, db.user, "update", async () => {
    throw Object.assign(new Error("Record not found"), { code: "P2025" });
  });

  await assert.rejects(lockUserUntil("gone", new Date()), { key: "users.missing" });
});

test('A new email address already in use is reported at the field "email"', async (t) => {
  replaceMethod(t, db.user, "update", async () => {
    throw uniqueViolation("email");
  });

  await assert.rejects(updateUserEmail("u1", "anna@example.ch"), {
    key: "users.emailExists",
    field: "email",
  });
});

test('The email address of a user who no longer exists is reported as "users.missing"', async (t) => {
  replaceMethod(t, db.user, "update", async () => {
    throw Object.assign(new Error("Record not found"), { code: "P2025" });
  });

  await assert.rejects(updateUserEmail("gone", "a@b.ch"), { key: "users.missing" });
});

test("A new password hash changes only the password and invalidates open reset links", async (t) => {
  const update = replaceMethod(t, db.user, "update", async () => ({ id: "u1" }));

  await updateUserPasswordHash("u1", "scrypt:v1:new-hash");

  const { where, data } = callArgument<{ where: unknown; data: unknown }>(update);
  assert.deepEqual(where, { id: "u1" });
  assert.deepEqual(data, {
    passwordHash: "scrypt:v1:new-hash",
    passwordResetTokens: { deleteMany: {} },
  });
});

test("A new email address invalidates open reset links sent to the old address", async (t) => {
  const update = replaceMethod(t, db.user, "update", async () => ({ id: "u1" }));

  await updateUserEmail("u1", "new@example.ch");

  assert.deepEqual(callArgument<{ data: unknown }>(update).data, {
    email: "new@example.ch",
    passwordResetTokens: { deleteMany: {} },
  });
});

/** Replaces the accesses of `deleteUser` and records the order of the writes. */
function mockDeletion(t: TestContext, found: object | null, admins = 2) {
  const order: string[] = [];
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "findUnique", async () => found);
  replaceMethod(t, db.user, "count", async () => admins);
  const removeSessions = replaceMethod(t, db.session, "deleteMany", async () => {
    order.push("sessions");
    return { count: 1 };
  });
  const removeUser = replaceMethod(t, db.user, "delete", async () => {
    order.push("user");
    return {};
  });
  return { order, removeSessions, removeUser };
}

test("Deleting removes the sessions first, then the user", async (t) => {
  const anna = { id: "u1", username: "anna", role: "user" };
  const { order, removeSessions, removeUser } = mockDeletion(t, anna);

  const deleted = await deleteUser("u1");

  assert.deepEqual(order, ["sessions", "user"]);
  assert.deepEqual(callArgument<{ where: unknown }>(removeSessions).where, { userId: "u1" });
  assert.deepEqual(callArgument<{ where: unknown }>(removeUser).where, { id: "u1" });
  assert.equal(deleted.username, "anna");
});

test("An administrator may be deleted as long as another one remains", async (t) => {
  const { removeUser } = mockDeletion(t, { id: "a2", username: "boss2", role: "admin" }, 2);

  await deleteUser("a2");

  assert.equal(removeUser.mock.callCount(), 1);
});

test("The last administrator cannot be deleted", async (t) => {
  const { order } = mockDeletion(t, { id: "a1", username: "boss", role: "admin" }, 1);

  await assert.rejects(deleteUser("a1"), { key: "users.lastAdminDelete" });

  assert.deepEqual(order, [], "neither sessions nor users are touched");
});

test('A user who no longer exists is reported as "users.missing" when deleting', async (t) => {
  mockDeletion(t, null);

  await assert.rejects(deleteUser("gone"), { key: "users.missing" });
});

test('A missing user is reported as "users.missing"', async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "findUnique", async () => null);

  await assert.rejects(updateUserAccess("gone", "user", ""), { key: "users.missing" });
});
