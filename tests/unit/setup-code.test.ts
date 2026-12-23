import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { announceSetupCode, discardSetupCode, isSetupCode } from "../../src/lib/setup-code";

/** Captures the log output and starts without a previous code. */
function captureLog(t: TestContext) {
  discardSetupCode();
  t.after(discardSetupCode);
  return t.mock.method(console, "info", () => undefined);
}

test("The code appears exactly once in the log and stays the same until it is discarded", (t) => {
  const log = captureLog(t);

  const code = announceSetupCode();

  assert.match(code, /^[0-9a-f]{16}$/);
  assert.equal(announceSetupCode(), code);
  assert.equal(log.mock.callCount(), 1);
  assert.ok(String(log.mock.calls[0].arguments[0]).includes(code));
});

test("Only the correct code is valid; spaces and capital letters do not matter", (t) => {
  captureLog(t);
  const code = announceSetupCode();

  assert.equal(isSetupCode(` ${code.toUpperCase()} `), true);
  assert.equal(isSetupCode(code.slice(1)), false);
  assert.equal(isSetupCode(""), false);
});

test("After discarding, the old code is no longer valid", (t) => {
  captureLog(t);
  const code = announceSetupCode();

  discardSetupCode();

  assert.equal(isSetupCode(code), false);
});
