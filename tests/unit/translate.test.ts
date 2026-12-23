import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createTranslator,
  splitPlaceholders,
  storageTranslator,
  translateStoredText,
} from "../../src/lib/i18n/translate";

const DE = createTranslator("de");
const EN = createTranslator("en");

test("The text is returned in the selected language", () => {
  assert.equal(DE("page.overview"), "Übersicht");
  assert.equal(EN("page.overview"), "Overview");
});

test("Placeholders are replaced by parameters", () => {
  assert.equal(EN("domains.visibleCount", { visible: 3, total: 7 }), "3 of 7 domains");
});

test("Singular and plural follow the parameter count", () => {
  assert.equal(DE("common.domainCount", { count: 1 }), "1 Domain");
  assert.equal(DE("common.domainCount", { count: 2 }), "2 Domains");
  assert.equal(EN("domains.remainingDays", { count: 1 }), "1 day");
  assert.equal(EN("domains.remainingDays", { count: 0 }), "0 days");
});

test("Without count the plural applies", () => {
  assert.equal(EN("common.domainCount"), "{count} domains");
});

test("Unknown placeholders remain for inserted elements", () => {
  assert.equal(
    DE("deleteGroup.description", { assigned: "Keine." }),
    "{name} wird gelöscht. Keine.",
  );
});

test("The translator knows language and regional format", () => {
  assert.equal(EN.locale, "en");
  assert.equal(EN.intlLocale, "en-GB");
  assert.equal(DE.intlLocale, "de-CH");
});

test("The same translator is reused per language", () => {
  assert.equal(createTranslator("en"), EN);
});

test("Stored texts are always English", () => {
  assert.equal(storageTranslator.locale, "en");
});

test("A text is split into parts at placeholders", () => {
  assert.deepEqual(splitPlaceholders("Start {dev} or {start}."), [
    "Start ",
    { placeholder: "dev" },
    " or ",
    { placeholder: "start" },
    ".",
  ]);
});

test("A text without placeholders stays one part", () => {
  assert.deepEqual(splitPlaceholders("Only text"), ["Only text"]);
});

test("Placeholders at the start and end create no empty parts", () => {
  assert.deepEqual(splitPlaceholders("{name} will be deleted. {assigned}"), [
    { placeholder: "name" },
    " will be deleted. ",
    { placeholder: "assigned" },
  ]);
});

test("A known stored check error is translated", () => {
  const stored = "Only publicly reachable domains can be checked.";

  assert.equal(
    translateStoredText(stored, DE),
    "Nur öffentlich erreichbare Domains können geprüft werden.",
  );
  assert.equal(translateStoredText(stored, EN), stored);
});

test("Unknown stored texts such as Node errors remain unchanged", () => {
  const nodeError = "getaddrinfo ENOTFOUND example.invalid";

  assert.equal(translateStoredText(nodeError, DE), nodeError);
});
