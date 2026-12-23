import { z } from "zod";
import { AppError } from "./i18n/app-error";
import { en, type MessageKey } from "./i18n/messages/en";
import type { MessageParams, Translator } from "./i18n/translate";

/**
 * Shared building blocks for input validation. The schemas run in the browser (field hints) and on
 * the server (binding check); this module must therefore not import anything server-side. Schema
 * messages are translation keys, never fixed texts.
 */

/** A validation error with field name (empty = entire input) and translation key. */
export interface FieldIssue {
  field: string;
  key: MessageKey;
  params?: MessageParams;
}

/** Translated error message per field name, as shown by the forms. */
export type FieldErrors = Partial<Record<string, string>>;

/** Recognizes messages that are a key of the dictionary. */
function isMessageKey(value: string): value is MessageKey {
  return Object.hasOwn(en, value);
}

/** Limits of a length or range error as placeholders `{min}`/`{max}`. */
function limitParams(issue: z.ZodError["issues"][number]): MessageParams | undefined {
  if (issue.code === "too_big") return { max: Number(issue.maximum) };
  if (issue.code === "too_small") return { min: Number(issue.minimum) };
  return undefined;
}

/**
 * Converts Zod errors into translation keys. Errors without their own message (e.g. wrong type)
 * carry Zod's English default text and therefore become `validation.invalid`.
 */
export function toFieldIssues(error: z.ZodError): FieldIssue[] {
  return error.issues.map((issue) => ({
    field: String(issue.path[0] ?? ""),
    key: isMessageKey(issue.message) ? issue.message : "validation.invalid",
    params: limitParams(issue),
  }));
}

/**
 * Translates the first error of each field; further errors of the same field follow after the
 * correction.
 */
export function translateIssues(issues: FieldIssue[], t: Translator): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) errors[issue.field] ??= t(issue.key, issue.params);
  return errors;
}

/**
 * Checks an input on the server and throws an `AppError` with the field on the first error. The
 * order follows the fields in the schema and is therefore predictable.
 */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const [issue] = toFieldIssues(result.error);
  throw new AppError(issue.key, issue.params, issue.field || undefined);
}

/**
 * Assigns application errors of a check without its own field (e.g. `normalizeDomain`) to a field.
 */
export function onField<T>(field: string, check: () => T): T {
  try {
    return check();
  } catch (error) {
    if (error instanceof AppError && !error.field)
      throw new AppError(error.key, error.params, field);
    throw error;
  }
}

/** Text values of a form; files do not occur in these forms. */
export function formValues(form: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of form) if (typeof value === "string") values[key] = value;
  return values;
}

/**
 * Control characters (e.g. line break, tab, null character) and invisible direction changes
 * (Bidi_Control). They can fake log lines, reverse the display or collide with internal markers.
 * `trim()` already removes a byte order mark at the edges.
 */
const CONTROL_CHARACTERS = /[\p{Cc}\p{Bidi_Control}]/u;

/**
 * Free text such as names and labels: trimmed, normalized to NFC (an "é" is always the same
 * character, also as a key) and without control characters. Accented letters and punctuation stay
 * allowed; the output protects against XSS and injection, not a ban on characters.
 */
export function plainTextSchema(max: number, tooLong: MessageKey = "validation.tooLong") {
  return z
    .string()
    .trim()
    .normalize("NFC")
    .max(max, { error: tooLong })
    .refine((value) => !CONTROL_CHARACTERS.test(value), {
      error: "validation.controlCharacters",
    });
}

/** ID of a record (domain, log entry) as server actions receive it from the browser. */
export const idSchema = z.string().min(1).max(100);

/** Checkbox of a form: when checked it sends "on", otherwise the value is missing. */
export const checkboxSchema = z
  .string()
  .optional()
  .transform((value) => value === "on");

/** Whole number from a text field; empty or fractional inputs get the same message. */
export function integerSchema(min: number, max: number, error: MessageKey) {
  return z
    .string({ error })
    .trim()
    .regex(/^\d+$/, { error })
    .transform(Number)
    .pipe(z.number().int({ error }).min(min, { error }).max(max, { error }));
}
