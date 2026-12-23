import dns from "node:dns/promises";
import type { TestContext } from "node:test";
import { db } from "../../src/lib/db";
import type { InternalCertificateTarget } from "../../src/types/certificate-target";

/**
 * Replaces a method (e.g. of a Prisma delegate such as `db.settings`) for one test and restores
 * it afterwards. This way no unit test accesses the real database.
 */
export function replaceMethod(
  t: TestContext,
  target: object,
  key: string,
  implementation: (...args: never[]) => unknown,
) {
  const object = target as Record<string, unknown>;
  const original = object[key];
  const replacement = t.mock.fn(implementation);
  object[key] = replacement;
  t.after(() => {
    object[key] = original;
  });
  return replacement;
}

/** Runs transactions directly on `db`, whose methods the test has replaced. */
export function runTransactionsDirectly(t: TestContext) {
  replaceMethod(t, db, "$transaction", (async (work: (tx: typeof db) => Promise<unknown>) =>
    work(db)) as never);
}

/** Answers DNS queries without network and replaces the stored internal targets. */
export function mockAddressLookup(
  t: TestContext,
  addresses = ["93.184.215.14"],
  targets: InternalCertificateTarget[] = [],
) {
  replaceMethod(t, dns, "lookup", async () => addresses.map((address) => ({ address })));
  replaceMethod(t, db.certificateInternalTarget, "findMany", async () =>
    targets.map((target, index) => ({
      ...target,
      id: String(index),
      addresses: JSON.stringify(target.addresses),
    })),
  );
}

/** First argument of the n-th call of a replaced Prisma method. */
export function callArgument<T>(mock: { mock: { calls: { arguments: unknown[] }[] } }, call = 0) {
  return mock.mock.calls[call].arguments[0] as T;
}
