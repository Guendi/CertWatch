import assert from "node:assert/strict";
import { test } from "node:test";
import { nextTabIndex } from "../../src/lib/tab-keyboard";

const TAB_COUNT = 3;

test("Arrow keys switch to the neighbouring tab", () => {
  assert.equal(nextTabIndex("ArrowRight", 0, TAB_COUNT), 1);
  assert.equal(nextTabIndex("ArrowLeft", 2, TAB_COUNT), 1);
});

test("At the edge the arrow keys wrap around to the other side", () => {
  assert.equal(nextTabIndex("ArrowRight", 2, TAB_COUNT), 0);
  assert.equal(nextTabIndex("ArrowLeft", 0, TAB_COUNT), 2);
});

test("Home and End jump to the first and last tab", () => {
  assert.equal(nextTabIndex("Home", 1, TAB_COUNT), 0);
  assert.equal(nextTabIndex("End", 1, TAB_COUNT), 2);
});

test("Other keys trigger no change", () => {
  assert.equal(nextTabIndex("Enter", 1, TAB_COUNT), null);
  assert.equal(nextTabIndex("ArrowDown", 1, TAB_COUNT), null);
});

test("Without tabs there is no target", () => {
  assert.equal(nextTabIndex("ArrowRight", 0, 0), null);
});
