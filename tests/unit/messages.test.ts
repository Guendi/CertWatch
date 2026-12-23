import assert from "node:assert/strict";
import { test } from "node:test";
import { de } from "../../src/lib/i18n/messages/de";
import { en, type Message, type MessageKey } from "../../src/lib/i18n/messages/en";

const KEYS = Object.keys(en) as MessageKey[];

/** All placeholder names of a text, sorted and without duplicates. */
function placeholders(message: Message) {
  const texts = typeof message === "string" ? [message] : [message.one, message.other];
  const names = texts.flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]));
  return [...new Set(names)].sort();
}

test("German contains exactly the keys of the English dictionary", () => {
  assert.deepEqual(Object.keys(de).sort(), [...KEYS].sort());
});

test("Every translation uses the same placeholders as the English text", () => {
  for (const key of KEYS) assert.deepEqual(placeholders(de[key]), placeholders(en[key]), key);
});

test("Plural texts are plural texts in both languages", () => {
  for (const key of KEYS)
    assert.equal(typeof de[key] === "string", typeof en[key] === "string", key);
});

test("No text is empty", () => {
  for (const [key, message] of [...Object.entries(de), ...Object.entries(en)])
    for (const text of typeof message === "string" ? [message] : [message.one, message.other])
      assert.ok(text.trim(), key);
});
