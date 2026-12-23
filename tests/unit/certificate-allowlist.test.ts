import assert from "node:assert/strict";
import { test } from "node:test";
import { assertCertificateAddressesAllowed } from "../../src/lib/certificate-allowlist";

const TARGET = { hostname: "server01.example.com", port: 4432 };
const RULE = { ...TARGET, addresses: ["10.20.30.40", "fd00::1234"] };
const CONFIG = [RULE];

/** Checks the policy without DNS or network connections. */
function check(addresses: string[], configuration: unknown = [], target = TARGET) {
  return assertCertificateAddressesAllowed(
    target,
    addresses.map((address) => ({ address })),
    configuration,
  );
}

test("external targets work without configuration; private and reserved networks stay blocked", () => {
  check(["93.184.215.14", "2606:4700:4700::1111"]);
  for (const address of [
    "10.20.30.40",
    "172.16.0.1",
    "192.168.1.1",
    "fd00::1",
    "127.0.0.1",
    "::1",
    "169.254.169.254",
    "fe80::1",
    "100.64.0.1",
    "0.0.0.0",
    "::",
    "224.0.0.1",
    "::ffff:10.20.30.40",
    "2002:a14:1e28::1",
    "64:ff9b::a14:1e28",
    "not-an-ip",
  ])
    assert.throws(() => check([address]), /public/, address);
  assert.throws(() => check([]), /public/);
  assert.throws(() => check(["93.184.215.14", "10.20.30.40"]), /public/);
});

test("exception requires the exact host, port and IP, including every DNS result", () => {
  check(RULE.addresses, CONFIG);
  check(["::ffff:10.20.30.40"], CONFIG);
  check(["fd00:0:0:0:0:0:0:1234"], CONFIG);
  for (const addresses of [
    ["10.20.30.41"],
    ["127.0.0.1"],
    ["169.254.169.254"],
    ["10.20.30.40", "10.20.30.41"],
    ["10.20.30.40", "93.184.215.14"],
  ])
    assert.throws(() => check(addresses, CONFIG), /public/);
  for (const target of [
    { ...TARGET, port: 443 },
    { ...TARGET, hostname: "other.example.com" },
    { ...TARGET, hostname: "server01.example.com.evil.example" },
  ])
    assert.throws(() => check(["10.20.30.40"], CONFIG, target), /public/);
  check(["93.184.215.14"], CONFIG, { hostname: "external.example", port: 443 });
});

test("invalid stored rules fail closed, even for public targets", () => {
  const invalidEntries = [
    {},
    null,
    { ...RULE, hostname: "*.example.com" },
    { ...RULE, hostname: "10.20.30.40" },
    { ...RULE, hostname: "https://server01.example.com" },
    { ...RULE, hostname: "server01.example.com:4432" },
    { ...RULE, port: 0 },
    { ...RULE, port: 65536 },
    { ...RULE, port: 1.5 },
    { ...RULE, port: "4432" },
    { ...RULE, addresses: [] },
    { ...RULE, addresses: ["10.0.0.0/8"] },
    { ...RULE, unknown: true },
    ...["127.0.0.1", "::1", "169.254.169.254", "fe80::1", "93.184.215.14", "fd00::1%eth0"].map(
      (address) => ({ ...RULE, addresses: [address] }),
    ),
  ];
  for (const configuration of [
    "not-an-array",
    {},
    null,
    [RULE, RULE],
    ...invalidEntries.map((entry) => [entry]),
  ])
    assert.throws(() => check(["93.184.215.14"], configuration), /configuration/);
  check(["93.184.215.14"], []);
});
