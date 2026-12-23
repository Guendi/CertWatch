import assert from "node:assert/strict";
import { test } from "node:test";
import { connectGroup } from "../../src/lib/group-name";
import { deleteGroupSchema, groupFormSchema, groupNameSchema } from "../../src/lib/schemas/group";
import { parseInput } from "../../src/lib/validation";

/** Validates a group name like the Server Actions do. */
function groupName(input: unknown) {
  return parseInput(groupNameSchema, input);
}

test("Group name is taken over without surrounding spaces", () => {
  assert.equal(groupName("  Customers  "), "Customers");
});

test('An empty group name is allowed and means "no group"', () => {
  assert.equal(groupName(""), "");
  assert.equal(groupName("   "), "");
});

test("A group name with exactly 80 characters is allowed", () => {
  const name = "a".repeat(80);

  assert.equal(groupName(name), name);
});

test("A group name with more than 80 characters is rejected", () => {
  assert.throws(() => groupName("a".repeat(81)), /at most 80 characters/);
});

test("Spaces at the edges do not count towards the maximum length", () => {
  assert.equal(groupName(` ${"a".repeat(80)} `), "a".repeat(80));
});

test("Umlauts and punctuation are allowed in group names", () => {
  const name = `Büro Zürich "Nord" – Kunde's Server! $1 & <Test>`;

  assert.equal(groupName(name), name);
});

test("Control characters and invisible direction changes are rejected", () => {
  const LINE_BREAK = String.fromCodePoint(0x0a);
  const NULL = String.fromCodePoint(0x00);
  const RIGHT_TO_LEFT_OVERRIDE = String.fromCodePoint(0x202e);

  for (const control of [LINE_BREAK, NULL, RIGHT_TO_LEFT_OVERRIDE])
    assert.throws(() => groupName(`Customers${control}Server`), /Control characters/);
});

test("Decomposed umlauts become the composed form so that names stay unique", () => {
  const decomposed = `Mu${String.fromCodePoint(0x0308)}ller`;

  assert.equal(groupName(decomposed), "Müller");
});

test("Values that are not text are rejected", () => {
  // Server Actions are publicly reachable and can receive arbitrary values.
  assert.throws(() => groupName(null), /Invalid input/);
  assert.throws(() => groupName(42), /Invalid input/);
});

test("Creating and renaming require a name and report the field", () => {
  assert.throws(
    () => parseInput(groupFormSchema, { name: "  " }),
    (error: Error & { field?: string }) =>
      /enter a group name/.test(error.message) && error.field === "name",
  );
});

test("When deleting, a new target group is required, otherwise an empty selection is allowed", () => {
  assert.deepEqual(parseInput(deleteGroupSchema(), { target: "" }), { target: "" });
  assert.throws(() => parseInput(deleteGroupSchema(true), { target: "" }), /group name/);
});

test("Connecting a group creates a missing group with the same name", () => {
  assert.deepEqual(connectGroup("Customers"), {
    connectOrCreate: { where: { name: "Customers" }, create: { name: "Customers" } },
  });
});
