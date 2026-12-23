import "dotenv/config";
import { db } from "../../src/lib/db";
import { replaceResetToken } from "../../src/lib/data/password-reset";
import { insertPermissionGroup } from "../../src/lib/data/permission-groups";
import { insertSession } from "../../src/lib/data/sessions";
import { createUser } from "../../src/lib/users";
import { serializePermissions } from "../../src/lib/roles";
import { E2E_GROUPS } from "./e2e-accounts";
import { generateSessionToken, hashSessionToken, sessionExpiry } from "../../src/lib/session-token";

/** All browser test accounts carry this prefix so that they can be removed safely. */
const E2E_PREFIX = "e2e-";

/** Events that the tests create in the log and delete afterwards. */
const E2E_LOG_EVENTS = [
  "auth.login",
  "auth.login.failed",
  "auth.locked",
  "auth.logout",
  "user.created",
  "users.create.failed",
  "user.access.changed",
  "users.access.failed",
  "user.unlocked",
  "users.unlock.failed",
  "account.email.changed",
  "account.email.failed",
  "account.password.changed",
  "account.password.failed",
  "account.avatar.changed",
  "account.avatar.removed",
  "account.avatar.failed",
  "user.email.changed",
  "users.email.failed",
  "user.password.set",
  "users.password.failed",
  "user.deleted",
  "users.delete.failed",
  "user.locked",
  "users.lock.failed",
  "permissionGroup.created",
  "permissionGroup.changed",
  "permissionGroup.deleted",
  "permissionGroup.create.failed",
  "permissionGroup.update.failed",
  "permissionGroup.delete.failed",
  "password.reset.done",
  "password.reset.failed",
];

/** Removes test accounts before test groups, because a group with members cannot be deleted. */
async function removeE2eAccounts() {
  const where = { username: { startsWith: E2E_PREFIX } };
  await db.session.deleteMany({ where: { user: where } });
  await db.user.deleteMany({ where });
  await db.permissionGroup.deleteMany({ where: { name: { startsWith: E2E_PREFIX } } });
}

/** Creates the test administrator with a valid session and prints the cookie token. */
async function seed() {
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!password) throw new Error("E2E_ADMIN_PASSWORD is missing.");
  await removeE2eAccounts();
  for (const { name, permissions } of Object.values(E2E_GROUPS))
    await insertPermissionGroup(name, serializePermissions(permissions));
  const admin = await createUser({
    username: `${E2E_PREFIX}admin`,
    email: `${E2E_PREFIX}admin@example.test`,
    password,
    passwordConfirm: password,
    role: "admin",
  });
  const token = generateSessionToken();
  await insertSession(admin.id, hashSessionToken(token), sessionExpiry());
  console.log(JSON.stringify({ token }));
}

/** Creates a valid reset link for a test account; no mail is sent. */
async function issueResetToken(username: string) {
  const user = await db.user.findUniqueOrThrow({ where: { username } });
  const token = generateSessionToken();
  const now = new Date();
  await replaceResetToken(
    user.id,
    hashSessionToken(token),
    new Date(now.getTime() + 10 * 60_000),
    now,
  );
  console.log(JSON.stringify({ token }));
}

/** Removes test accounts, test groups and the log entries created by the tests since `startedAt` (ms). */
async function cleanup(startedAt: number) {
  await removeE2eAccounts();
  await db.auditLog.deleteMany({
    where: { createdAt: { gte: new Date(startedAt) }, event: { in: E2E_LOG_EVENTS } },
  });
}

const [command, argument] = process.argv.slice(2);
try {
  if (command === "seed") await seed();
  else if (command === "reset-token") await issueResetToken(argument);
  else if (command === "cleanup") await cleanup(Number(argument));
  else throw new Error(`Unknown command: ${command}`);
} finally {
  await db.$disconnect();
}
