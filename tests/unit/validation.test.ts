import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { AppError } from "../../src/lib/i18n/app-error";
import { createTranslator } from "../../src/lib/i18n/translate";
import { addDomainSchema, domainGroupSchema } from "../../src/lib/schemas/domain";
import { retentionFormSchema } from "../../src/lib/schemas/logs";
import {
  formValues,
  idSchema,
  onField,
  parseInput,
  toFieldIssues,
  translateIssues,
} from "../../src/lib/validation";

const EN = createTranslator("en");

/** Validation errors of a schema as the form receives them. */
function issuesOf(schema: z.ZodType, input: unknown) {
  const result = schema.safeParse(input);
  assert.equal(result.success, false);
  return toFieldIssues(result.error!);
}

test("Keys from the schema are preserved, Zod's default texts are replaced", () => {
  const schema = z.object({ name: z.string().min(1, { error: "group.nameRequired" }) });

  assert.deepEqual(issuesOf(schema, { name: "" }), [
    { field: "name", key: "group.nameRequired", params: { min: 1 } },
  ]);
  // Wrong type without its own message: no Zod default text in the interface.
  assert.equal(issuesOf(schema, { name: 42 })[0].key, "validation.invalid");
});

test("Length limits are passed as placeholders", () => {
  const schema = z.object({ name: z.string().max(3, { error: "validation.tooLong" }) });

  const errors = translateIssues(issuesOf(schema, { name: "abcd" }), EN);

  assert.deepEqual(errors, { name: "At most 3 characters allowed." });
});

test("Only the first error is shown per field", () => {
  const schema = z.object({
    port: z.string().regex(/^\d+$/, { error: "settings.invalidSmtpPort" }).min(2),
  });

  const errors = translateIssues(issuesOf(schema, { port: "x" }), EN);

  assert.deepEqual(Object.keys(errors), ["port"]);
  assert.equal(errors.port, "Please enter a port between 1 and 65535.");
});

test("parseInput throws the first error as an AppError with a field", () => {
  assert.throws(
    () => parseInput(retentionFormSchema, { days: "3651" }),
    (error) => error instanceof AppError && error.field === "days",
  );
  assert.deepEqual(parseInput(retentionFormSchema, { days: " 0 " }), { days: 0 });
});

test("onField assigns errors without a field and leaves other errors unchanged", () => {
  assert.throws(
    () =>
      onField("hostname", () => {
        throw new AppError("domain.notPublic");
      }),
    (error) => error instanceof AppError && error.field === "hostname",
  );
  const technical = new Error("ECONNRESET");
  assert.throws(
    () =>
      onField("hostname", () => {
        throw technical;
      }),
    (error) => error === technical,
  );
});

test("IDs must be non-empty text of limited length", () => {
  assert.equal(idSchema.safeParse("cmabc123").success, true);
  for (const value of ["", "a".repeat(101), 42, { id: "x" }])
    assert.equal(idSchema.safeParse(value).success, false, String(value));
});

test("The domain dialog requires a hostname and, when creating a group, its name", () => {
  assert.equal(issuesOf(addDomainSchema(), { hostname: " ", groupName: "" })[0].field, "hostname");
  assert.deepEqual(issuesOf(domainGroupSchema(true), { groupName: "" })[0], {
    field: "groupName",
    key: "group.nameRequired",
    params: undefined,
  });
  assert.deepEqual(parseInput(domainGroupSchema(), { groupName: " Customers " }), {
    groupName: "Customers",
  });
});

test("Form values contain only text", () => {
  const form = new FormData();
  form.set("days", "7");
  form.set("upload", new Blob(["x"]));

  assert.deepEqual(formValues(form), { days: "7" });
});
