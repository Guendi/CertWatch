import { z } from "zod";
import { DEFAULT_ROLE, ROLES, type Role } from "../roles";
import { idSchema } from "../validation";

/** Length according to RFC 5321. */
export const EMAIL_MAX_LENGTH = 254;
/**
 * Minimum length instead of character rules: long passwords are stronger than forced special
 * characters.
 */
export const PASSWORD_MIN_LENGTH = 12;
/** Upper limit so that nobody can strain the expensive password check with huge inputs. */
export const PASSWORD_MAX_LENGTH = 128;
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 32;

/**
 * Username as a technical identifier: allowlist of characters, lower case and without "@". It can
 * therefore never be confused with an email address, and the sign-in can accept both.
 */
export const usernameSchema = z
  .string({ error: "auth.usernameRequired" })
  .trim()
  .toLowerCase()
  .min(1, { error: "auth.usernameRequired" })
  .pipe(
    z.string().regex(new RegExp(`^[a-z0-9._-]{${USERNAME_MIN_LENGTH},${USERNAME_MAX_LENGTH}}$`), {
      error: "auth.usernameInvalid",
    }),
  );

/** Email address: trimmed and in lower case so that it stays unique. */
export const emailSchema = z
  .string({ error: "auth.emailRequired" })
  .trim()
  .toLowerCase()
  .min(1, { error: "auth.emailRequired" })
  .max(EMAIL_MAX_LENGTH, { error: "validation.tooLong" })
  .pipe(z.email({ error: "auth.emailInvalid" }));

/** Password at sign-in. Never trim or change it: spaces can be part of the password. */
const enteredPasswordSchema = z
  .string({ error: "auth.passwordRequired" })
  .min(1, { error: "auth.passwordRequired" })
  .max(PASSWORD_MAX_LENGTH, { error: "auth.passwordTooLong" });

/** New password with a minimum length; spaces are kept (see `enteredPasswordSchema`). */
export const newPasswordSchema = z
  .string({ error: "auth.passwordRequired" })
  .min(PASSWORD_MIN_LENGTH, { error: "auth.passwordTooShort" })
  .max(PASSWORD_MAX_LENGTH, { error: "auth.passwordTooLong" });

/** Username or email address for signing in and resetting the password. */
const identifierSchema = z
  .string({ error: "auth.identifierRequired" })
  .trim()
  .toLowerCase()
  .min(1, { error: "auth.identifierRequired" })
  .max(EMAIL_MAX_LENGTH, { error: "validation.tooLong" });

/** Sign-in form: username or email address. */
export const loginSchema = z.object({
  identifier: identifierSchema,
  password: enteredPasswordSchema,
});

/** "Forgot your password?": names the account by username or email address. */
export const forgotPasswordSchema = z.object({ identifier: identifierSchema });

/** Role of a user; unknown values come from manipulated requests. */
export const roleSchema = z.enum(ROLES, { error: "users.roleInvalid" });

/** Group that provides the permissions; empty for administrators, they do not need one. */
const groupIdSchema = z
  .string({ error: "users.groupInvalid" })
  .max(100, { error: "users.groupInvalid" })
  .default("");

/**
 * A user without the administrator role needs a group; otherwise they would have no defined
 * permissions.
 */
function groupMatchesRole(data: { role: Role; groupId: string }) {
  return data.role === "admin" || data.groupId !== "";
}
const GROUP_REQUIRED = { error: "users.groupRequired", path: ["groupId"] };

/** Repetition of the new password; `passwordsMatch` checks equality on the form as a whole. */
const passwordConfirmSchema = z
  .string({ error: "auth.passwordConfirmRequired" })
  .min(1, { error: "auth.passwordConfirmRequired" });

/** Both password fields must match; the error appears on the field for the repetition. */
function passwordsMatch(data: { password: string; passwordConfirm: string }) {
  return data.password === data.passwordConfirm;
}
const PASSWORD_MISMATCH = { error: "auth.passwordMismatch", path: ["passwordConfirm"] };

/** Initial setup: the first account, always an administrator. */
export const setupSchema = z
  .object({
    setupCode: z
      .string({ error: "setup.codeRequired" })
      .trim()
      .min(1, { error: "setup.codeRequired" })
      .max(100, { error: "setup.codeWrong" }),
    username: usernameSchema,
    email: emailSchema,
    password: newPasswordSchema,
    passwordConfirm: passwordConfirmSchema,
  })
  .refine(passwordsMatch, PASSWORD_MISMATCH);

/** Dialog "Create user". */
export const createUserSchema = z
  .object({
    username: usernameSchema,
    email: emailSchema,
    password: newPasswordSchema,
    passwordConfirm: passwordConfirmSchema,
    role: roleSchema.default(DEFAULT_ROLE),
    groupId: groupIdSchema,
  })
  .refine(passwordsMatch, PASSWORD_MISMATCH)
  .refine(groupMatchesRole, GROUP_REQUIRED);

/**
 * My account: new email address; the current password confirms that the account owner makes the
 * change.
 */
export const changeEmailSchema = z.object({
  email: emailSchema,
  currentPassword: enteredPasswordSchema,
});

/** My account: new password with repetition; the current password confirms the account owner. */
export const changePasswordSchema = z
  .object({
    currentPassword: enteredPasswordSchema,
    password: newPasswordSchema,
    passwordConfirm: passwordConfirmSchema,
  })
  .refine(passwordsMatch, PASSWORD_MISMATCH);

/** Dialog "Change role and group". */
export const updateUserAccessSchema = z
  .object({
    id: idSchema,
    role: roleSchema,
    groupId: groupIdSchema,
  })
  .refine(groupMatchesRole, GROUP_REQUIRED);

/**
 * Link from the email: the token is random, here it is only protected against empty and huge
 * inputs.
 */
const resetTokenSchema = z
  .string({ error: "passwordReset.invalidToken" })
  .min(1, { error: "passwordReset.invalidToken" })
  .max(200, { error: "passwordReset.invalidToken" });

/** New password after following the link from the email, with repetition. */
export const resetPasswordSchema = z
  .object({
    token: resetTokenSchema,
    password: newPasswordSchema,
    passwordConfirm: passwordConfirmSchema,
  })
  .refine(passwordsMatch, PASSWORD_MISMATCH);

/** User management: new email address of another user's account. */
export const adminChangeEmailSchema = z.object({ id: idSchema, email: emailSchema });

/** User management: new password for another user's account, repeated to catch typing errors. */
export const adminSetPasswordSchema = z
  .object({ id: idSchema, password: newPasswordSchema, passwordConfirm: passwordConfirmSchema })
  .refine(passwordsMatch, PASSWORD_MISMATCH);

/** User management actions that only name an account: unlocking and deleting. */
export const userIdSchema = z.object({ id: idSchema });

export type CreateUserInput = z.output<typeof createUserSchema>;
