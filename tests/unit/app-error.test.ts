import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../../src/lib/i18n/app-error";

test("An application error carries the English text for logs", () => {
  const error = new AppError("group.nameTooLong", { max: 80 });

  assert.equal(error.message, "The group name may contain at most 80 characters.");
});

test("Key and parameters are preserved for translation", () => {
  const error = new AppError("group.exists", { name: "Customers" });

  assert.equal(error.key, "group.exists");
  assert.deepEqual(error.params, { name: "Customers" });
});

test("An application error is an Error without a technical code", () => {
  const error = new AppError("domain.invalid");

  assert.ok(error instanceof Error);
  assert.equal("code" in error, false);
});
