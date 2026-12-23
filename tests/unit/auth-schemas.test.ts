import { test } from "node:test";
import assert from "node:assert/strict";
import {
  adminChangeEmailSchema,
  adminSetPasswordSchema,
  changeEmailSchema,
  changePasswordSchema,
  createUserSchema,
  forgotPasswordSchema,
  loginSchema,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  resetPasswordSchema,
  setupSchema,
  updateUserAccessSchema,
  userIdSchema,
} from "../../src/lib/schemas/auth";
import { parseInput } from "../../src/lib/validation";

const VALID_PASSWORD = "a long password";
const SETUP_CODE = "0123456789abcdef";
const PASSWORD_WITH_CONFIRMATION = {
  password: VALID_PASSWORD,
  passwordConfirm: VALID_PASSWORD,
};

/** First error key and field of a rejected input. */
function rejection(schema: Parameters<typeof parseInput>[0], input: unknown) {
  try {
    parseInput(schema, input);
  } catch (error) {
    const { key, field } = error as { key: string; field?: string };
    return { key, field };
  }
  return undefined;
}

test("Username is lowercased and trimmed", () => {
  const data = parseInput(setupSchema, {
    setupCode: SETUP_CODE,
    username: "  Max.Sample ",
    email: "max@example.ch",
    ...PASSWORD_WITH_CONFIRMATION,
  });

  assert.equal(data.username, "max.sample");
});

test("Username allows only the listed characters and never an @", () => {
  for (const username of ["ab", "with spaces", "max@example.ch", "umlaut-ä", "x".repeat(33)])
    assert.deepEqual(
      rejection(setupSchema, {
        setupCode: SETUP_CODE,
        username,
        email: "a@b.ch",
        ...PASSWORD_WITH_CONFIRMATION,
      }),
      { key: "auth.usernameInvalid", field: "username" },
    );
});

test("Email address is lowercased and its format is checked", () => {
  const data = parseInput(setupSchema, {
    setupCode: SETUP_CODE,
    username: "max",
    email: " Max@Example.CH ",
    ...PASSWORD_WITH_CONFIRMATION,
  });

  assert.equal(data.email, "max@example.ch");
  assert.deepEqual(
    rejection(setupSchema, {
      setupCode: SETUP_CODE,
      username: "max",
      email: "not-an-email",
      ...PASSWORD_WITH_CONFIRMATION,
    }),
    { key: "auth.emailInvalid", field: "email" },
  );
});

test("A new password needs the minimum length and must not be arbitrarily long", () => {
  const base = { username: "max", email: "max@example.ch" };

  const tooShort = "x".repeat(PASSWORD_MIN_LENGTH - 1);
  const tooLong = "x".repeat(PASSWORD_MAX_LENGTH + 1);

  assert.deepEqual(
    rejection(setupSchema, {
      setupCode: SETUP_CODE,
      ...base,
      password: tooShort,
      passwordConfirm: tooShort,
    }),
    { key: "auth.passwordTooShort", field: "password" },
  );
  assert.deepEqual(
    rejection(setupSchema, {
      setupCode: SETUP_CODE,
      ...base,
      password: tooLong,
      passwordConfirm: tooLong,
    }),
    { key: "auth.passwordTooLong", field: "password" },
  );
});

test("The password is neither trimmed nor changed", () => {
  const password = `  ${VALID_PASSWORD}  `;

  assert.equal(parseInput(loginSchema, { identifier: "max", password }).password, password);
});

test("Sign-in accepts username or email and requires both values", () => {
  assert.equal(
    parseInput(loginSchema, { identifier: " Max@Example.ch ", password: "x" }).identifier,
    "max@example.ch",
  );
  assert.deepEqual(rejection(loginSchema, { identifier: "", password: "x" }), {
    key: "auth.identifierRequired",
    field: "identifier",
  });
  assert.deepEqual(rejection(loginSchema, { identifier: "max", password: "" }), {
    key: "auth.passwordRequired",
    field: "password",
  });
});

test("New users get the role user by default and need a group for it", () => {
  const base = { username: "anna", email: "anna@example.ch", ...PASSWORD_WITH_CONFIRMATION };

  const data = parseInput(createUserSchema, { ...base, groupId: "g1" });

  assert.equal(data.role, "user");
  assert.equal(data.groupId, "g1");
  assert.deepEqual(rejection(createUserSchema, base), {
    key: "users.groupRequired",
    field: "groupId",
  });
});

test("An administrator needs no group", () => {
  const base = { username: "anna", email: "anna@example.ch", ...PASSWORD_WITH_CONFIRMATION };

  assert.equal(parseInput(createUserSchema, { ...base, role: "admin" }).groupId, "");
});

test("Unknown roles are rejected", () => {
  const base = { username: "anna", email: "anna@example.ch", ...PASSWORD_WITH_CONFIRMATION };

  assert.equal(rejection(createUserSchema, { ...base, role: "root" })?.key, "users.roleInvalid");
});

test("Changing role and group requires a group for users", () => {
  assert.equal(
    parseInput(updateUserAccessSchema, { id: "u1", role: "user", groupId: "g1" }).groupId,
    "g1",
  );
  assert.deepEqual(rejection(updateUserAccessSchema, { id: "u1", role: "user", groupId: "" }), {
    key: "users.groupRequired",
    field: "groupId",
  });
  assert.equal(
    rejection(updateUserAccessSchema, { id: "u1", role: "admin", groupId: "" }),
    undefined,
  );
});

test("The repetition must confirm the password and the error appears at its own field", () => {
  const base = { username: "max", email: "max@example.ch", password: VALID_PASSWORD };

  assert.deepEqual(
    rejection(setupSchema, {
      setupCode: SETUP_CODE,
      ...base,
      passwordConfirm: "something entirely different",
    }),
    {
      key: "auth.passwordMismatch",
      field: "passwordConfirm",
    },
  );
  assert.deepEqual(
    rejection(setupSchema, { setupCode: SETUP_CODE, ...base, passwordConfirm: "" }),
    {
      key: "auth.passwordConfirmRequired",
      field: "passwordConfirm",
    },
  );
  assert.deepEqual(rejection(createUserSchema, { ...base, passwordConfirm: "different" }), {
    key: "auth.passwordMismatch",
    field: "passwordConfirm",
  });
});

test("Password repetition is compared without trimming, spaces count", () => {
  const base = { username: "max", email: "max@example.ch", password: VALID_PASSWORD };

  assert.equal(
    rejection(setupSchema, {
      setupCode: SETUP_CODE,
      ...base,
      passwordConfirm: `${VALID_PASSWORD} `,
    })?.key,
    "auth.passwordMismatch",
  );
});

test("Changing the email requires the address and the current password", () => {
  assert.deepEqual(
    parseInput(changeEmailSchema, { email: " New@Example.CH ", currentPassword: "old" }),
    { email: "new@example.ch", currentPassword: "old" },
  );
  assert.deepEqual(rejection(changeEmailSchema, { email: "broken", currentPassword: "old" }), {
    key: "auth.emailInvalid",
    field: "email",
  });
  assert.deepEqual(rejection(changeEmailSchema, { email: "new@example.ch", currentPassword: "" }), {
    key: "auth.passwordRequired",
    field: "currentPassword",
  });
});

test("Changing the password checks minimum length and repetition of the new password", () => {
  const base = { currentPassword: "old", ...PASSWORD_WITH_CONFIRMATION };

  assert.deepEqual(parseInput(changePasswordSchema, base), base);
  assert.deepEqual(
    rejection(changePasswordSchema, { ...base, password: "short", passwordConfirm: "short" }),
    { key: "auth.passwordTooShort", field: "password" },
  );
  assert.deepEqual(rejection(changePasswordSchema, { ...base, passwordConfirm: "different" }), {
    key: "auth.passwordMismatch",
    field: "passwordConfirm",
  });
  assert.deepEqual(rejection(changePasswordSchema, { ...base, currentPassword: "" }), {
    key: "auth.passwordRequired",
    field: "currentPassword",
  });
});

test("Forgot password requires username or email and normalizes it", () => {
  assert.deepEqual(parseInput(forgotPasswordSchema, { identifier: "  Anna@Example.CH " }), {
    identifier: "anna@example.ch",
  });
  assert.deepEqual(rejection(forgotPasswordSchema, { identifier: "   " }), {
    key: "auth.identifierRequired",
    field: "identifier",
  });
});

test("Resetting requires a token, a password of minimum length and its repetition", () => {
  const base = { token: "abc", ...PASSWORD_WITH_CONFIRMATION };

  assert.deepEqual(parseInput(resetPasswordSchema, base), base);
  assert.deepEqual(rejection(resetPasswordSchema, { ...base, token: "" }), {
    key: "passwordReset.invalidToken",
    field: "token",
  });
  assert.equal(
    rejection(resetPasswordSchema, { ...base, token: "x".repeat(201) })?.key,
    "passwordReset.invalidToken",
  );
  assert.deepEqual(
    rejection(resetPasswordSchema, { ...base, password: "short", passwordConfirm: "short" }),
    { key: "auth.passwordTooShort", field: "password" },
  );
  assert.deepEqual(rejection(resetPasswordSchema, { ...base, passwordConfirm: "different" }), {
    key: "auth.passwordMismatch",
    field: "passwordConfirm",
  });
});

test("Administration: changing an email address requires an account and a valid address", () => {
  assert.deepEqual(parseInput(adminChangeEmailSchema, { id: "u1", email: " New@Example.CH " }), {
    id: "u1",
    email: "new@example.ch",
  });
  assert.equal(rejection(adminChangeEmailSchema, { id: "", email: "a@b.ch" })?.field, "id");
  assert.deepEqual(rejection(adminChangeEmailSchema, { id: "u1", email: "broken" }), {
    key: "auth.emailInvalid",
    field: "email",
  });
});

test("Administration: setting a password checks length and repetition, not the old password", () => {
  const base = { id: "u1", ...PASSWORD_WITH_CONFIRMATION };

  assert.deepEqual(parseInput(adminSetPasswordSchema, base), base);
  assert.deepEqual(rejection(adminSetPasswordSchema, { ...base, passwordConfirm: "different" }), {
    key: "auth.passwordMismatch",
    field: "passwordConfirm",
  });
  assert.deepEqual(
    rejection(adminSetPasswordSchema, { ...base, password: "short", passwordConfirm: "short" }),
    { key: "auth.passwordTooShort", field: "password" },
  );
  assert.equal(rejection(adminSetPasswordSchema, { ...base, id: "" })?.field, "id");
});

test("Unlocking and deleting name exactly one account", () => {
  assert.deepEqual(parseInput(userIdSchema, { id: "u1" }), { id: "u1" });
  assert.equal(rejection(userIdSchema, {})?.field, "id");
  assert.equal(rejection(userIdSchema, { id: "" })?.field, "id");
});

test("Changing role and group requires an ID, a role and a group", () => {
  assert.equal(
    rejection(updateUserAccessSchema, { id: "", role: "user", groupId: "g1" })?.field,
    "id",
  );
  assert.deepEqual(parseInput(updateUserAccessSchema, { id: "u1", role: "user", groupId: "g1" }), {
    id: "u1",
    role: "user",
    groupId: "g1",
  });
});

test("The initial setup requires the code from the server log", () => {
  const account = { username: "max", email: "max@example.ch", ...PASSWORD_WITH_CONFIRMATION };

  for (const setupCode of [undefined, "", "   "])
    assert.deepEqual(rejection(setupSchema, { ...account, setupCode }), {
      key: "setup.codeRequired",
      field: "setupCode",
    });
});
