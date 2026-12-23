import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GRANTABLE_PERMISSIONS,
  hasPermission,
  isRole,
  parsePermissions,
  serializePermissions,
} from "../../src/lib/roles";

test("Administrators have every permission, even without an individual grant", () => {
  const admin = { role: "admin", permissions: [] };

  for (const permission of [...GRANTABLE_PERMISSIONS, "users.manage", "mail.server"] as const)
    assert.equal(hasPermission(admin, permission), true);
});

test("Users may only do what their group allows", () => {
  const user = { role: "user", permissions: ["logs.read" as const] };

  assert.equal(hasPermission(user, "logs.read"), true);
  assert.equal(hasPermission(user, "logs.delete"), false);
  assert.equal(hasPermission(user, "mail.configure"), false);
});

test("User management and mail server stay reserved for administrators, even with manipulated permissions", () => {
  const user = { role: "user", permissions: ["users.manage", "mail.server"] as never };

  assert.equal(hasPermission(user, "users.manage"), false);
  assert.equal(hasPermission(user, "mail.server"), false);
});

test("The permission for email settings does not include the mail server", () => {
  const user = { role: "user", permissions: ["mail.configure" as const] };

  assert.equal(hasPermission(user, "mail.configure"), true);
  assert.equal(hasPermission(user, "mail.server"), false);
});

test("An unknown role has no permissions", () => {
  assert.equal(isRole("superuser"), false);
  assert.equal(hasPermission({ role: "superuser", permissions: [] }, "domains.check"), false);
});

test("Stored permissions are read without unknown entries", () => {
  assert.deepEqual(parsePermissions("logs.read,does.not.exist,domains.check"), [
    "logs.read",
    "domains.check",
  ]);
  assert.deepEqual(parsePermissions(""), []);
});

test("Permissions are stored without duplicates in a fixed order", () => {
  assert.equal(
    serializePermissions(["logs.read", "domains.manage", "logs.read", "users.manage"]),
    "domains.manage,logs.read",
  );
});
