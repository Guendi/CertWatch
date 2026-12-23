import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { db } from "../../src/lib/db";
import { toUserRecord } from "../../src/lib/data/users";
import { hashPassword } from "../../src/lib/password";
import type { AuthUser } from "../../src/types/auth";
import {
  changeManagedUserEmail,
  changeOwnEmail,
  changeOwnPassword,
  createFirstAdmin,
  createUser,
  deleteManagedUser,
  lockManagedUser,
  setManagedUserPassword,
  toAuthUser,
  toManagedUser,
  unlockUser,
  verifyCredentials,
} from "../../src/lib/users";
import { MANUAL_LOCK_UNTIL } from "../../src/lib/login-lock";
import { announceSetupCode, discardSetupCode, isSetupCode } from "../../src/lib/setup-code";
import { createDeviceToken } from "../../src/lib/trusted-device";
import { callArgument, replaceMethod, runTransactionsDirectly } from "./db-mock";

const PASSWORD = "a long password";
const NOW = new Date("2026-12-06T10:00:00.000Z");
const MINUTE = 60_000;

/** Stored user as returned by the database. */
async function storedUser(overrides: Record<string, unknown> = {}) {
  return {
    id: "u1",
    username: "anna",
    email: "anna@example.ch",
    passwordHash: await hashPassword(PASSWORD),
    role: "user",
    group: { id: "g1", name: "Auditors", permissions: "logs.read,unknown" },
    createdAt: new Date(0),
    failedLoginCount: 0,
    lockedUntil: null,
    ...overrides,
  };
}

/** State of the failed-attempt counter and lock before the sign-in attempt. */
interface LockState {
  failedLoginCount: number;
  lockedUntil: Date | null;
}

/**
 * Replaces the database accesses of the counted sign-in attempt and returns the write call that
 * stores counter and lock.
 */
function mockAttemptCounter(
  t: TestContext,
  state: LockState = { failedLoginCount: 0, lockedUntil: null },
) {
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "findUnique", async () => state);
  return replaceMethod(t, db.user, "update", async ({ data }: { data: object }) => ({
    id: "u1",
    username: "anna",
    email: "anna@example.ch",
    role: "user",
    permissions: "",
    ...data,
  }));
}

/** Signs in repeatedly with the given password and returns the error key or "ok". */
async function loginOutcome(password: string) {
  try {
    await verifyCredentials("anna", password, NOW);
    return "ok";
  } catch (error) {
    return (error as { key?: string }).key;
  }
}

test("Sign-in returns the user without the password hash and with parsed permissions", async (t) => {
  const user = await storedUser();
  replaceMethod(t, db.user, "findFirst", async () => user);
  mockAttemptCounter(t);

  const result = await verifyCredentials("anna", PASSWORD);

  assert.deepEqual(result, {
    id: "u1",
    username: "anna",
    email: "anna@example.ch",
    role: "user",
    groupId: "g1",
    groupName: "Auditors",
    permissions: ["logs.read"],
    avatarVersion: null,
  });
});

test("Sign-in searches by username or email address", async (t) => {
  const find = replaceMethod(t, db.user, "findFirst", async () => storedUser());
  mockAttemptCounter(t);

  await verifyCredentials("anna@example.ch", PASSWORD);

  assert.deepEqual(callArgument<{ where: unknown }>(find).where, {
    OR: [{ username: "anna@example.ch" }, { email: "anna@example.ch" }],
  });
});

test("A wrong password and an unknown account result in the same message", async (t) => {
  const find = replaceMethod(t, db.user, "findFirst", async () => storedUser());
  mockAttemptCounter(t);

  await assert.rejects(verifyCredentials("anna", "wrong"), {
    key: "auth.invalidCredentials",
    field: undefined,
  });

  find.mock.mockImplementation(async () => null);
  await assert.rejects(verifyCredentials("nobody", PASSWORD), {
    key: "auth.invalidCredentials",
    field: undefined,
  });
});

test("An unknown account is not counted", async (t) => {
  replaceMethod(t, db.user, "findFirst", async () => null);
  const update = mockAttemptCounter(t);

  await assert.rejects(verifyCredentials("nobody", PASSWORD), { key: "auth.invalidCredentials" });

  assert.equal(update.mock.callCount(), 0);
});

test("The first and second failed attempts are counted without locking", async (t) => {
  replaceMethod(t, db.user, "findFirst", async () => storedUser());
  const update = mockAttemptCounter(t, { failedLoginCount: 1, lockedUntil: null });

  const outcome = await loginOutcome("wrong");

  assert.equal(outcome, "auth.invalidCredentials");
  assert.deepEqual(callArgument<{ data: unknown }>(update).data, {
    failedLoginCount: 2,
    lockedUntil: null,
  });
});

test("The third failed attempt locks the account for 15 minutes", async (t) => {
  replaceMethod(t, db.user, "findFirst", async () => storedUser());
  const update = mockAttemptCounter(t, { failedLoginCount: 2, lockedUntil: null });

  const outcome = await loginOutcome("wrong");

  assert.equal(outcome, "auth.accountLockedNow");
  assert.deepEqual(callArgument<{ data: unknown }>(update).data, {
    failedLoginCount: 3,
    lockedUntil: new Date(NOW.getTime() + 15 * MINUTE),
  });
});

test("Errors of an existing account name it for the log, an unknown account does not", async (t) => {
  const find = replaceMethod(t, db.user, "findFirst", async () => storedUser());
  mockAttemptCounter(t, { failedLoginCount: 2, lockedUntil: null });

  await assert.rejects(verifyCredentials("anna", "wrong", NOW), {
    key: "auth.accountLockedNow",
    params: { name: "anna", attempts: 3, minutes: 15 },
  });

  find.mock.mockImplementation(async () => null);
  await assert.rejects(verifyCredentials("nobody", PASSWORD, NOW), {
    key: "auth.invalidCredentials",
    params: undefined,
  });
});

test("A failed attempt before the lock names the account for the log", async (t) => {
  replaceMethod(t, db.user, "findFirst", async () => storedUser());
  mockAttemptCounter(t);

  await assert.rejects(verifyCredentials("anna", "wrong", NOW), {
    key: "auth.invalidCredentials",
    params: { name: "anna" },
  });
});

test("The third attempt with the correct password signs in and resets the counter", async (t) => {
  replaceMethod(t, db.user, "findFirst", async () => storedUser());
  const update = mockAttemptCounter(t, { failedLoginCount: 2, lockedUntil: null });

  const outcome = await loginOutcome(PASSWORD);

  assert.equal(outcome, "ok");
  assert.deepEqual(callArgument<{ data: unknown }>(update, 1).data, {
    failedLoginCount: 0,
    lockedUntil: null,
  });
});

test("A locked account is rejected even with the correct password and not counted further", async (t) => {
  replaceMethod(t, db.user, "findFirst", async () => storedUser());
  const update = mockAttemptCounter(t, {
    failedLoginCount: 3,
    lockedUntil: new Date(NOW.getTime() + MINUTE),
  });

  const outcome = await loginOutcome(PASSWORD);

  assert.equal(outcome, "auth.accountLocked");
  assert.equal(update.mock.callCount(), 0);
});

test("Counting restarts after the lock has expired", async (t) => {
  replaceMethod(t, db.user, "findFirst", async () => storedUser());
  const update = mockAttemptCounter(t, {
    failedLoginCount: 3,
    lockedUntil: new Date(NOW.getTime() - MINUTE),
  });

  const outcome = await loginOutcome("wrong");

  assert.equal(outcome, "auth.invalidCredentials");
  assert.deepEqual(callArgument<{ data: unknown }>(update).data, {
    failedLoginCount: 1,
    lockedUntil: null,
  });
});

test("An administrator lifts the lock and resets the counter", async (t) => {
  const update = replaceMethod(t, db.user, "update", async () => ({
    id: "u1",
    username: "anna",
    email: "anna@example.ch",
    role: "user",
    permissions: "",
  }));

  const user = await unlockUser({ id: "u1" });

  assert.equal(user.username, "anna");
  assert.deepEqual(callArgument<{ data: unknown }>(update).data, {
    failedLoginCount: 0,
    lockedUntil: null,
  });
});

const SIGNED_IN: AuthUser = {
  id: "u1",
  username: "anna",
  email: "anna@example.ch",
  role: "user",
  groupId: null,
  groupName: null,
  permissions: [],
  avatarVersion: null,
};

/** Argument of the write call that saves after counting and resetting the failed attempts. */
function savedChange(update: Parameters<typeof callArgument>[0]) {
  const CALL_AFTER_SIGN_IN_CHECK = 2;
  return callArgument<{ data: Record<string, unknown> }>(update, CALL_AFTER_SIGN_IN_CHECK).data;
}

test("The email address is changed after confirmation with the password", async (t) => {
  replaceMethod(t, db.user, "findFirst", async () => storedUser());
  const update = mockAttemptCounter(t);

  const user = await changeOwnEmail(SIGNED_IN, {
    email: " New@Example.CH ",
    currentPassword: PASSWORD,
  });

  assert.equal((savedChange(update) as { email: string }).email, "new@example.ch");
  assert.equal(user.id, "u1");
});

test("A wrong current password is reported at the field and changes nothing", async (t) => {
  replaceMethod(t, db.user, "findFirst", async () => storedUser());
  const update = mockAttemptCounter(t);

  await assert.rejects(
    changeOwnEmail(SIGNED_IN, { email: "new@example.ch", currentPassword: "wrong" }),
    { key: "account.currentPasswordWrong", field: "currentPassword" },
  );

  assert.equal(update.mock.callCount(), 1, "only the failed attempt is counted");
});

test("A locked account is reported openly during password confirmation", async (t) => {
  replaceMethod(t, db.user, "findFirst", async () => storedUser());
  mockAttemptCounter(t, { failedLoginCount: 3, lockedUntil: new Date(Date.now() + 60_000) });

  await assert.rejects(
    changeOwnPassword(SIGNED_IN, {
      currentPassword: PASSWORD,
      password: "a new long password",
      passwordConfirm: "a new long password",
    }),
    { key: "auth.accountLocked", params: { name: "anna" } },
  );
});

test("The new password is stored only as a hash and differs from the old one", async (t) => {
  const user = await storedUser();
  replaceMethod(t, db.user, "findFirst", async () => user);
  const update = mockAttemptCounter(t);
  const newPassword = "a new long password";

  await changeOwnPassword(SIGNED_IN, {
    currentPassword: PASSWORD,
    password: newPassword,
    passwordConfirm: newPassword,
  });

  const { passwordHash } = savedChange(update) as { passwordHash: string };
  assert.ok(passwordHash.startsWith("scrypt:v1:"));
  assert.notEqual(passwordHash, user.passwordHash);
  assert.ok(!passwordHash.includes(newPassword));
});

test("A different repetition is rejected before the password is checked", async (t) => {
  const find = replaceMethod(t, db.user, "findFirst", async () => storedUser());

  await assert.rejects(
    changeOwnPassword(SIGNED_IN, {
      currentPassword: PASSWORD,
      password: "a new long password",
      passwordConfirm: "something completely different",
    }),
    { key: "auth.passwordMismatch", field: "passwordConfirm" },
  );

  assert.equal(find.mock.callCount(), 0);
});

const MANAGER: AuthUser = {
  id: "admin1",
  username: "boss",
  email: "boss@example.ch",
  role: "admin",
  groupId: null,
  groupName: null,
  permissions: [],
  avatarVersion: null,
};

/** Replaces saving a user and returns the write call. */
function mockUserUpdate(t: TestContext) {
  return replaceMethod(t, db.user, "update", async ({ data }: { data: object }) => ({
    id: "u1",
    username: "anna",
    email: "anna@example.ch",
    role: "user",
    permissions: "",
    ...data,
  }));
}

test("An administrator changes the email address of another user", async (t) => {
  const update = mockUserUpdate(t);

  const user = await changeManagedUserEmail(MANAGER, { id: "u1", email: " New@Example.CH " });

  assert.deepEqual(callArgument<{ where: unknown }>(update).where, { id: "u1" });
  assert.equal(callArgument<{ data: { email: string } }>(update).data.email, "new@example.ch");
  assert.equal(user.email, "new@example.ch");
});

test("An administrator sets a password and ends the sessions of the user", async (t) => {
  const update = mockUserUpdate(t);
  const endSessions = replaceMethod(t, db.session, "deleteMany", async () => ({ count: 2 }));
  const newPassword = "a new long password";

  await setManagedUserPassword(MANAGER, {
    id: "u1",
    password: newPassword,
    passwordConfirm: newPassword,
  });

  const { passwordHash } = callArgument<{ data: { passwordHash: string } }>(update).data;
  assert.ok(passwordHash.startsWith("scrypt:v1:"));
  assert.ok(!passwordHash.includes(newPassword));
  assert.deepEqual(callArgument<{ where: unknown }>(endSessions).where, { userId: "u1" });
});

test("An administrator does not change or delete the own account through the administration", async (t) => {
  const update = mockUserUpdate(t);
  const endSessions = replaceMethod(t, db.session, "deleteMany", async () => ({ count: 0 }));
  const own = { id: MANAGER.id };
  const enteredPassword = "a new long password";

  await assert.rejects(changeManagedUserEmail(MANAGER, { ...own, email: "a@b.ch" }), {
    key: "users.ownAccount",
  });
  await assert.rejects(
    setManagedUserPassword(MANAGER, {
      ...own,
      password: enteredPassword,
      passwordConfirm: enteredPassword,
    }),
    { key: "users.ownAccount" },
  );
  await assert.rejects(deleteManagedUser(MANAGER, own), { key: "users.cannotDeleteSelf" });

  assert.equal(update.mock.callCount(), 0);
  assert.equal(endSessions.mock.callCount(), 0);
});

test("A password repeated differently is rejected before anything is saved", async (t) => {
  const update = mockUserUpdate(t);

  await assert.rejects(
    setManagedUserPassword(MANAGER, {
      id: "u1",
      password: "a new long password",
      passwordConfirm: "something completely different",
    }),
    { key: "auth.passwordMismatch", field: "passwordConfirm" },
  );

  assert.equal(update.mock.callCount(), 0);
});

test("An administrator locks a user permanently and ends their sessions", async (t) => {
  const update = mockUserUpdate(t);
  const endSessions = replaceMethod(t, db.session, "deleteMany", async () => ({ count: 2 }));

  const user = await lockManagedUser(MANAGER, { id: "u1" });

  assert.deepEqual(callArgument<{ data: unknown }>(update).data, {
    lockedUntil: MANUAL_LOCK_UNTIL,
  });
  assert.deepEqual(callArgument<{ where: unknown }>(endSessions).where, { userId: "u1" });
  assert.equal(user.username, "anna");
});

test("An administrator does not lock the own account", async (t) => {
  const update = mockUserUpdate(t);

  await assert.rejects(lockManagedUser(MANAGER, { id: MANAGER.id }), {
    key: "users.cannotLockSelf",
  });

  assert.equal(update.mock.callCount(), 0);
});

test("A manually locked account is rejected even with the correct password", async (t) => {
  replaceMethod(t, db.user, "findFirst", async () => storedUser());
  const update = mockAttemptCounter(t, { failedLoginCount: 0, lockedUntil: MANUAL_LOCK_UNTIL });

  const outcome = await loginOutcome(PASSWORD);

  assert.equal(outcome, "auth.accountLocked");
  assert.equal(update.mock.callCount(), 0);
});

test("An administrator deletes another user", async (t) => {
  runTransactionsDirectly(t);
  replaceMethod(t, db.user, "findUnique", async () => ({
    id: "u1",
    username: "anna",
    email: "anna@example.ch",
    role: "user",
    permissions: "",
  }));
  replaceMethod(t, db.session, "deleteMany", async () => ({ count: 1 }));
  const remove = replaceMethod(t, db.user, "delete", async () => ({}));

  const user = await deleteManagedUser(MANAGER, { id: "u1" });

  assert.deepEqual(callArgument<{ where: unknown }>(remove).where, { id: "u1" });
  assert.equal(user.username, "anna");
});

test("Unlocking requires a user ID", async () => {
  await assert.rejects(unlockUser({}), { key: "validation.invalid" });
});

test("The administration shows only a lock that is still active", async () => {
  const user = toUserRecord((await storedUser()) as never);

  const ongoing = toManagedUser(
    { ...user, lockedUntil: new Date(NOW.getTime() + MINUTE) } as never,
    NOW,
  );
  const expired = toManagedUser(
    { ...user, lockedUntil: new Date(NOW.getTime() - MINUTE) } as never,
    NOW,
  );

  assert.equal(ongoing.lockedUntil, "2026-12-06T10:01:00.000Z");
  assert.equal(ongoing.lockedManually, false);
  assert.equal(expired.lockedUntil, null);
  assert.equal(expired.lockedManually, false);
  assert.ok(!JSON.stringify(ongoing).includes("scrypt"));
});

test("The administration recognizes a manual lock", async () => {
  const user = toUserRecord((await storedUser({ lockedUntil: MANUAL_LOCK_UNTIL })) as never);

  const managed = toManagedUser(user, NOW);

  assert.equal(managed.lockedManually, true);
  assert.equal(managed.lockedUntil, MANUAL_LOCK_UNTIL.toISOString());
});

test("A new user is stored with a hashed password and their group", async (t) => {
  const create = replaceMethod(t, db.user, "create", async ({ data }: { data: object }) => ({
    id: "u2",
    createdAt: new Date(0),
    ...data,
  }));

  const user = await createUser({
    username: "Bernd",
    email: "Bernd@Example.ch",
    password: PASSWORD,
    passwordConfirm: PASSWORD,
    role: "user",
    groupId: "g1",
  });

  const { data } = callArgument<{ data: Record<string, string> }>(create);
  assert.equal(data.username, "bernd");
  assert.equal(data.email, "bernd@example.ch");
  assert.equal(data.groupId, "g1");
  assert.ok(data.passwordHash.startsWith("scrypt:v1:"));
  assert.ok(!JSON.stringify(user).includes("scrypt"));
});

test("A new administrator belongs to no group, even if one is submitted", async (t) => {
  const create = replaceMethod(t, db.user, "create", async ({ data }: { data: object }) => ({
    id: "u3",
    createdAt: new Date(0),
    ...data,
  }));

  await createUser({
    username: "manager",
    email: "manager@example.ch",
    password: PASSWORD,
    passwordConfirm: PASSWORD,
    role: "admin",
    groupId: "g1",
  });

  assert.equal(callArgument<{ data: { groupId: unknown } }>(create).data.groupId, null);
});

test("A new user without the administrator role needs a group", async (t) => {
  const create = replaceMethod(t, db.user, "create", async () => ({}));

  await assert.rejects(
    createUser({
      username: "bernd",
      email: "bernd@example.ch",
      password: PASSWORD,
      passwordConfirm: PASSWORD,
      role: "user",
    }),
    { key: "users.groupRequired", field: "groupId" },
  );
  assert.equal(create.mock.callCount(), 0);
});

test('A group that does not exist is reported at the field "groupId"', async (t) => {
  replaceMethod(t, db.user, "create", async () => {
    throw Object.assign(new Error("Foreign key constraint failed"), { code: "P2003" });
  });

  await assert.rejects(
    createUser({
      username: "bernd",
      email: "bernd@example.ch",
      password: PASSWORD,
      passwordConfirm: PASSWORD,
      role: "user",
      groupId: "does-not-exist",
    }),
    { key: "users.groupInvalid", field: "groupId" },
  );
});

test("Invalid input is reported before anything is saved", async (t) => {
  const create = replaceMethod(t, db.user, "create", async () => ({}));

  await assert.rejects(createUser({ username: "x", email: "broken", password: "short" }), {
    key: "auth.usernameInvalid",
    field: "username",
  });
  assert.equal(create.mock.callCount(), 0);
});

/** Starts an initial setup without log output and returns its code. */
function startSetup(t: TestContext) {
  discardSetupCode();
  t.after(discardSetupCode);
  t.mock.method(console, "info", () => undefined);
  return announceSetupCode();
}

test("The initial setup always creates an administrator, no matter what is submitted", async (t) => {
  const setupCode = startSetup(t);
  replaceMethod(t, db, "$transaction", (async (work: (tx: typeof db) => Promise<unknown>) =>
    work(db)) as never);
  replaceMethod(t, db.user, "count", async () => 0);
  const insert = replaceMethod(t, db.user, "create", async ({ data }: { data: object }) => ({
    id: "u1",
    createdAt: new Date(0),
    ...data,
  }));

  const admin = await createFirstAdmin({
    setupCode,
    username: "boss",
    email: "boss@example.ch",
    password: PASSWORD,
    passwordConfirm: PASSWORD,
    role: "user",
    groupId: "g1",
  });

  assert.equal(admin.role, "admin");
  assert.equal(callArgument<{ data: { groupId: unknown } }>(insert).data.groupId, null);
  assert.equal(isSetupCode(setupCode), false, "the code is valid only once");
});

test("Without the correct code nobody creates the first administrator", async (t) => {
  startSetup(t);
  replaceMethod(t, db.user, "count", async () => 0);
  const insert = replaceMethod(t, db.user, "create", async () => ({}));

  await assert.rejects(
    createFirstAdmin({
      setupCode: "0000000000000000",
      username: "stranger",
      email: "stranger@example.ch",
      password: PASSWORD,
      passwordConfirm: PASSWORD,
    }),
    { key: "setup.codeWrong", field: "setupCode" },
  );

  assert.equal(insert.mock.callCount(), 0);
});

/** Data of an account that strangers have just locked with wrong passwords. */
const LOCKED_BY_STRANGERS = {
  failedLoginCount: 3,
  lockedUntil: new Date(NOW.getTime() + MINUTE),
};

test("A trusted device signs in despite a lock caused by strangers", async (t) => {
  const user = await storedUser(LOCKED_BY_STRANGERS);
  replaceMethod(t, db.user, "findFirst", async () => user);
  mockAttemptCounter(t, LOCKED_BY_STRANGERS);

  const result = await verifyCredentials("anna", PASSWORD, NOW, createDeviceToken(user));

  assert.equal(result.username, "anna");
});

test("A trusted device needs the correct password as well", async (t) => {
  const user = await storedUser();
  replaceMethod(t, db.user, "findFirst", async () => user);
  mockAttemptCounter(t);

  await assert.rejects(verifyCredentials("anna", "wrong", NOW, createDeviceToken(user)), {
    key: "auth.invalidCredentials",
  });
});

test("A manual lock applies to a trusted device as well", async (t) => {
  const locked = { failedLoginCount: 0, lockedUntil: MANUAL_LOCK_UNTIL };
  const user = await storedUser(locked);
  replaceMethod(t, db.user, "findFirst", async () => user);
  mockAttemptCounter(t, locked);

  await assert.rejects(verifyCredentials("anna", PASSWORD, NOW, createDeviceToken(user)), {
    key: "auth.accountLocked",
  });
});

test("Unknown permissions in the database are dropped when reading", () => {
  assert.deepEqual(
    toAuthUser({
      id: "u1",
      username: "a",
      email: "a@b.ch",
      role: "user",
      groupId: "g1",
      groupName: "Group",
      permissions: "x,logs.delete",
      avatarVersion: null,
    }).permissions,
    ["logs.delete"],
  );
});
