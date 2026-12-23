import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../../src/lib/i18n/app-error";
import { createTranslator } from "../../src/lib/i18n/translate";
import { localizeError, userFacingError } from "../../src/lib/user-error";

const FALLBACK = "Saving failed.";
const DE = createTranslator("de");
const EN = createTranslator("en");

test("Own validation errors are shown unchanged", () => {
  const error = new Error("Please enter a valid domain.");

  assert.equal(userFacingError(error, FALLBACK, DE), "Please enter a valid domain.");
});

test("Application errors appear in the interface language", () => {
  const error = new AppError("domain.invalid");

  assert.equal(userFacingError(error, FALLBACK, DE), "Bitte eine gültige Domain eingeben.");
  assert.equal(userFacingError(error, FALLBACK, EN), "Please enter a valid domain.");
});

test("Parameters of application errors are carried over into the translation", () => {
  const error = new AppError("group.exists", { name: "Customers" });

  assert.equal(localizeError(error, FALLBACK, EN), "The group “Customers” already exists.");
});

test("Technical errors with a code are replaced by the generic text", () => {
  // Prisma and Node errors carry a code and can contain internal details.
  const prismaError = Object.assign(new Error("Unique constraint failed on `hostname`"), {
    code: "P2002",
  });

  assert.equal(userFacingError(prismaError, FALLBACK, DE), FALLBACK);
});

test("Values that are not an Error result in the generic text", () => {
  assert.equal(userFacingError("broken", FALLBACK, DE), FALLBACK);
  assert.equal(userFacingError(undefined, FALLBACK, DE), FALLBACK);
  assert.equal(localizeError(undefined, FALLBACK, DE), FALLBACK);
});
