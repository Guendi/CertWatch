import "server-only";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, resolveLocale } from "./locales";
import { translatorFor } from "./translate";

/**
 * Language of the current request from the cookie; the default language without a valid selection.
 */
export async function getLocale() {
  return resolveLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}

/** Translator for server components, server actions and route handlers. */
export async function getTranslator() {
  return translatorFor((await cookies()).get(LOCALE_COOKIE)?.value);
}
