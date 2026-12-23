import { AppError } from "./i18n/app-error";
import type { Translator } from "./i18n/translate";

/**
 * Text of an error in the interface language: application errors are translated, other errors keep
 * their message, and values that are not an Error object result in the general text.
 */
export function localizeError(error: unknown, fallback: string, t: Translator) {
  if (error instanceof AppError) return t(error.key, error.params);
  return error instanceof Error ? error.message : fallback;
}

/**
 * Message for the interface: our own validation errors (without `code`) are shown, technical errors
 * (Prisma, Node with `code`) are replaced by a general text so that no internal details appear in
 * the browser.
 */
export function userFacingError(error: unknown, fallback: string, t: Translator) {
  return error instanceof Error && !("code" in error)
    ? localizeError(error, fallback, t)
    : fallback;
}

/** Error result of a server action; with a field, the form shows the message there. */
export function actionError(error: unknown, fallback: string, t: Translator) {
  const field = error instanceof AppError ? error.field : undefined;
  return { error: userFacingError(error, fallback, t), ...(field ? { field } : {}) };
}
