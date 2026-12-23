import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALE_LABELS,
  LOCALES,
  resolveLocale,
} from "../../src/lib/i18n/locales";

test("English and German are selectable, English is the default", () => {
  assert.deepEqual([...LOCALES], ["en", "de"]);
  assert.equal(DEFAULT_LOCALE, "en");
});

test("Known languages are taken from the cookie", () => {
  assert.equal(resolveLocale("en"), "en");
  assert.equal(resolveLocale("de"), "de");
});

test("Unknown, manipulated or missing values result in English", () => {
  for (const value of ["fr", "DE", "de-CH", '"><script>', "", undefined, null, 1])
    assert.equal(resolveLocale(value), "en", String(value));
});

test("Only supported languages count as valid", () => {
  assert.equal(isLocale("en"), true);
  assert.equal(isLocale("fr"), false);
  assert.equal(isLocale(undefined), false);
});

test("Every language has a name in the selection", () => {
  for (const locale of LOCALES) assert.ok(LOCALE_LABELS[locale].trim(), locale);
});
