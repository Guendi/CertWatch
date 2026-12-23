import assert from "node:assert/strict";
import { test } from "node:test";
import { filterUsers } from "../../src/lib/user-search";

const ADMIN = { username: "alice", email: "alice@example.com", groupName: null };
const OPERATOR = { username: "bob", email: "bob@example.org", groupName: "Web Team" };
const USERS = [ADMIN, OPERATOR];

test("Without a search text, all users are shown", () => {
  assert.deepEqual(filterUsers(USERS, "  "), USERS);
});

test("The search finds username, email address and group regardless of case", () => {
  assert.deepEqual(filterUsers(USERS, "ALI"), [ADMIN]);
  assert.deepEqual(filterUsers(USERS, "example.org"), [OPERATOR]);
  assert.deepEqual(filterUsers(USERS, " web team "), [OPERATOR]);
});

test("A search text without a match results in an empty list", () => {
  assert.deepEqual(filterUsers(USERS, "carol"), []);
});
