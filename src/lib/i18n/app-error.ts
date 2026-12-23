import type { MessageKey } from "./messages/en";
import { storageTranslator, type MessageParams } from "./translate";

/**
 * Application error with a translation key. `message` contains the text in the default language
 * (English) for logs, stored check errors and tests; the interface uses `key` and `params` to
 * translate into the browser's language. The text may safely appear in the browser. `field` names
 * the form field under which the form shows the error.
 */
export class AppError extends Error {
  constructor(
    readonly key: MessageKey,
    readonly params?: MessageParams,
    readonly field?: string,
  ) {
    super(storageTranslator(key, params));
    this.name = "AppError";
  }
}
