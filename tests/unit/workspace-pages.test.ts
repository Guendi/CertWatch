import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCALES } from "../../src/lib/i18n/locales";
import { createTranslator } from "../../src/lib/i18n/translate";
import { PAGE_PATHS, PAGE_TITLE_KEYS, type WorkspacePage } from "../../src/lib/workspace-pages";

const PAGES = Object.keys(PAGE_TITLE_KEYS) as WorkspacePage[];

test("Every page has a non-empty title in every language", () => {
  for (const locale of LOCALES) {
    const t = createTranslator(locale);
    for (const page of PAGES) assert.ok(t(PAGE_TITLE_KEYS[page]).trim(), `${locale}: ${page}`);
  }
});

test('Every page has a path starting with "/"', () => {
  assert.deepEqual(Object.keys(PAGE_PATHS).sort(), [...PAGES].sort());
  for (const page of PAGES) assert.match(PAGE_PATHS[page], /^\//, page);
});

test("No two pages share a path", () => {
  const paths = Object.values(PAGE_PATHS);

  assert.equal(new Set(paths).size, paths.length);
});
