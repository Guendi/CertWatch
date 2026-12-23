import assert from "node:assert/strict";
import { test } from "node:test";
// The import only creates the Prisma client; failureReason does not access the database.
import { failureReason } from "../../src/lib/audit";

// The case "error with a code" is already covered in monitor.test.ts.

test("Prisma errors without a code are described without the query text", () => {
  const error = Object.assign(new Error("SELECT * FROM Settings WHERE smtpPassword = 'secret'"), {
    name: "PrismaClientUnknownRequestError",
  });

  assert.equal(failureReason(error), "Database access failed.");
});

test("Ordinary errors keep their message", () => {
  assert.equal(failureReason(new Error("Timeout")), "Timeout");
});

test("Very long error messages are cut to 2000 characters", () => {
  const reason = failureReason(new Error("x".repeat(2500)));

  assert.equal(reason.length, 2000);
});

test('Values that are not errors result in "Unknown error."', () => {
  assert.equal(failureReason("just text"), "Unknown error.");
  assert.equal(failureReason(undefined), "Unknown error.");
});
