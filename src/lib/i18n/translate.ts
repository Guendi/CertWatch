import { DEFAULT_LOCALE, INTL_LOCALES, resolveLocale, type Locale } from "./locales";
import { de } from "./messages/de";
import { en, type Message, type MessageKey, type Messages } from "./messages/en";

const DICTIONARIES: Record<Locale, Messages> = { en, de };

/** Values for placeholders like `{name}`; `count` also selects singular or plural. */
export type MessageParams = Record<string, string | number>;

/** Returns the text of a key in a fixed language. */
export interface Translator {
  (key: MessageKey, params?: MessageParams): string;
  readonly locale: Locale;
  /** Regional format for `Intl`, e.g. "en-GB". */
  readonly intlLocale: string;
}

const PLACEHOLDER = /\{(\w+)\}/g;
/** Without the g flag: this keeps `test()` stateless (no `lastIndex` carried along). */
const HAS_PLACEHOLDER = /\{\w+\}/;

/** Replaces known placeholders; unknown ones stay, e.g. for elements in `RichText`. */
function interpolate(text: string, params: MessageParams = {}) {
  return text.replace(PLACEHOLDER, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/** Selects the plural form by the rules of the language; without `count` the plural applies. */
function selectForm(message: Message, locale: Locale, count: unknown) {
  if (typeof message === "string") return message;
  if (typeof count !== "number") return message.other;
  return new Intl.PluralRules(INTL_LOCALES[locale]).select(count) === "one"
    ? message.one
    : message.other;
}

const translators = new Map<Locale, Translator>();

/** Translator of a language; only one instance is created per language. */
export function createTranslator(locale: Locale): Translator {
  const cached = translators.get(locale);
  if (cached) return cached;
  const messages = DICTIONARIES[locale];
  const translate = (key: MessageKey, params?: MessageParams) =>
    interpolate(selectForm(messages[key], locale, params?.count), params);
  const translator = Object.assign(translate, { locale, intlLocale: INTL_LOCALES[locale] });
  translators.set(locale, translator);
  return translator;
}

/**
 * Translator for logs and other stored texts. These deliberately always use the default language
 * (English) so that the log does not change with the language of the browser that triggered the
 * entry. Also the default for emails as long as no other email language is stored.
 */
export const storageTranslator = createTranslator(DEFAULT_LOCALE);

/**
 * Translator for an unchecked language value (cookie, database); the default language if unknown.
 */
export function translatorFor(value: unknown) {
  return createTranslator(resolveLocale(value));
}

/** Part of a text: fixed text or the name of a placeholder that was not replaced. */
export type TextPart = string | { placeholder: string };

/** Splits a text at `{name}` placeholders so that React elements can be inserted there. */
export function splitPlaceholders(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(PLACEHOLDER)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push({ placeholder: match[1] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

let storedTextIndex: Map<string, MessageKey> | undefined;

/**
 * Translates a text stored in the default language (e.g. the check error of a domain) if it exactly
 * matches a dictionary text without parameters. Other texts, such as technical error messages from
 * Node, stay unchanged.
 */
export function translateStoredText(text: string, t: Translator) {
  storedTextIndex ??= new Map(
    (Object.entries(DICTIONARIES[DEFAULT_LOCALE]) as [MessageKey, Message][])
      .filter(([, message]) => typeof message === "string" && !HAS_PLACEHOLDER.test(message))
      .map(([key, message]) => [message as string, key]),
  );
  const key = storedTextIndex.get(text);
  return key ? t(key) : text;
}
