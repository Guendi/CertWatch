import assert from "node:assert/strict";
import { test } from "node:test";
import { describeCheck } from "../../src/lib/check-summary";
import { translatorFor } from "../../src/lib/i18n/translate";

const t = translatorFor("en");
const valid = { hostname: "valid.example", error: null };
const broken = { hostname: "broken.example", error: "Certificate has expired" };

test("A single check names the domain and reports a certificate problem as an error", () => {
  assert.deepEqual(describeCheck([valid], t), { success: "valid.example has been checked." });
  assert.match(describeCheck([broken], t).error!, /^broken\.example has been checked: there is/);
});

test("Checking all domains reports their number and how many have a problem", () => {
  assert.deepEqual(describeCheck([valid, valid], t), { success: "2 domains have been checked." });
  assert.match(describeCheck([valid, broken], t).error!, /^All 2 domains .* 1 of them has a/);
  assert.match(describeCheck([broken, broken], t).error!, /^All 2 domains .* 2 of them have a/);
});
