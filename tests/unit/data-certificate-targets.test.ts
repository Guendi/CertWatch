import assert from "node:assert/strict";
import { test } from "node:test";
import { db } from "../../src/lib/db";
import {
  listInternalCertificateTargets,
  saveInternalCertificateTarget,
  deleteInternalCertificateTarget,
} from "../../src/lib/data/certificate-targets";
import { internalTargetFormSchema } from "../../src/lib/schemas/certificate-allowlist";
import { callArgument, replaceMethod } from "./db-mock";

const TARGET = { hostname: "internal.example", port: 4432, addresses: ["10.20.30.40"] };

// Browser and server use the same port and IP check; an empty port always means 443.
test("GUI schema accepts private IPv4/ULA and defaults an empty port to 443", () => {
  const input = {
    hostname: "internal.example",
    port: "",
    addresses: "10.20.30.40, fd00::1 10.20.30.40",
  };
  assert.deepEqual(internalTargetFormSchema.parse(input), {
    hostname: "internal.example",
    port: 443,
    addresses: ["10.20.30.40", "fd00::1"],
  });
  for (const port of ["0", "65536", "1.5", "-1", "0x1150"]) {
    assert.equal(internalTargetFormSchema.safeParse({ ...input, port }).success, false);
  }
  for (const addresses of [
    "",
    "127.0.0.1",
    "::1",
    "169.254.169.254",
    "fe80::1",
    "8.8.8.8",
    "10.0.0.0/8",
  ]) {
    assert.equal(internalTargetFormSchema.safeParse({ ...input, addresses }).success, false);
  }
});

// Damaged records must not grant any network rights.
test("stored rules are decoded and validated; malformed JSON and invalid addresses fail closed", async (t) => {
  const find = replaceMethod(t, db.certificateInternalTarget, "findMany", async () => [
    { id: "one", ...TARGET, addresses: JSON.stringify(TARGET.addresses) },
  ]);
  assert.deepEqual(await listInternalCertificateTargets(), [{ id: "one", ...TARGET }]);
  for (const addresses of ["not-json", JSON.stringify(["127.0.0.1"])]) {
    find.mock.mockImplementation(async () => [{ id: "one", ...TARGET, addresses }]);
    await assert.rejects(listInternalCertificateTargets(), { key: "certificate.invalidAllowlist" });
  }
});

// Every change affects only the selected rule, never the other internal targets.
test("creating, editing and deleting use exact rows and persist canonical addresses", async (t) => {
  const create = replaceMethod(t, db.certificateInternalTarget, "create", async () => ({}));
  const update = replaceMethod(t, db.certificateInternalTarget, "update", async () => ({}));
  const remove = replaceMethod(t, db.certificateInternalTarget, "deleteMany", async () => ({
    count: 1,
  }));
  const data = { ...TARGET, addresses: JSON.stringify(TARGET.addresses) };
  await saveInternalCertificateTarget(TARGET);
  assert.deepEqual(callArgument(create), { data });
  await saveInternalCertificateTarget(TARGET, "one");
  assert.deepEqual(callArgument(update), { where: { id: "one" }, data });
  await deleteInternalCertificateTarget("one");
  assert.deepEqual(callArgument(remove), { where: { id: "one" } });
});

// Server validation also stops bypassed browser checks and handles database duplicates.
test("invalid targets never reach writes and duplicate host/port pairs become a field error", async (t) => {
  const create = replaceMethod(t, db.certificateInternalTarget, "create", async () => {
    throw { code: "P2002" };
  });
  await assert.rejects(saveInternalCertificateTarget({ ...TARGET, addresses: ["127.0.0.1"] }), {
    key: "certificate.invalidAllowlist",
  });
  assert.equal(create.mock.callCount(), 0);
  await assert.rejects(saveInternalCertificateTarget(TARGET), {
    key: "allowlist.duplicate",
    field: "hostname",
  });
});
