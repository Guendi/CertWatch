import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { EventEmitter } from "node:events";
import dns from "node:dns/promises";
import tls from "node:tls";
import { normalizeDomain, inspectCertificate } from "../../src/lib/certificates";
import { parseCertificateTarget } from "../../src/lib/certificate-target";
import { db } from "../../src/lib/db";
import { replaceMethod } from "./db-mock";
import type { InternalCertificateTarget } from "../../src/types/certificate-target";

// Normalization must map different spellings to the same database key.
test("normalizes hostnames, URLs and international domains", () => {
  assert.equal(normalizeDomain(" HTTPS://Example.COM/path?q=test "), "example.com");
  assert.equal(normalizeDomain("example.com."), "example.com");
  assert.equal(normalizeDomain("bücher.de"), "xn--bcher-kva.de");
  assert.equal(normalizeDomain("example.com:4432"), "example.com:4432");
  assert.equal(normalizeDomain("https://Example.COM:4432/path"), "example.com:4432");
  assert.equal(normalizeDomain("example.com:443"), "example.com");
  assert.equal(normalizeDomain("http://example.com:80/path"), "example.com:80");
  assert.equal(normalizeDomain("http://example.com"), "example.com");
  assert.equal(normalizeDomain("http://example.com:443"), "example.com");
  assert.equal(normalizeDomain("example.com:0004432"), "example.com:4432");
  assert.equal(normalizeDomain("example.com:65535"), "example.com:65535");
  assert.deepEqual(parseCertificateTarget("example.com"), { hostname: "example.com", port: 443 });
  assert.deepEqual(parseCertificateTarget("example.com:4432"), {
    hostname: "example.com",
    port: 4432,
  });
});

// Forbidden input must never reach the point where a connection is opened.
test("rejects malformed input, IPs, credentials and invalid ports", () => {
  for (const value of [
    "",
    "localhost",
    "127.0.0.1",
    "https://[::1]",
    "https://example.com:0",
    "https://example.com:65536",
    "example.com:-1",
    "example.com:1.5",
    "example.com:+443",
    "example.com:443abc",
    "example.com:0x1150",
    "example.com:44\n32",
    "https://user:pass@example.com",
    "ftp://example.com",
    "bad_domain.com",
    "-bad.com",
  ]) {
    assert.throws(() => normalizeDomain(value), Error, value);
  }
});

/** Replaces the stored internal targets so that tests never use the real local allowlist. */
function configureInternalTargets(t: TestContext, targets: InternalCertificateTarget[] = []) {
  return replaceMethod(t, db.certificateInternalTarget, "findMany", async () =>
    targets.map((target, index) => ({
      ...target,
      id: String(index),
      addresses: JSON.stringify(target.addresses),
    })),
  );
}

/** TLS test socket without network; the real hostname check runs against subjectaltname. */
function mockTlsSocket(t: TestContext) {
  const socket = Object.assign(new EventEmitter(), {
    authorized: true,
    authorizationError: null,
    destroy: t.mock.fn(),
    getPeerCertificate: () => ({
      valid_from: "Oct 01 00:00:00 2026 GMT",
      valid_to: "Nov 01 00:00:00 2026 GMT",
      subjectaltname: "DNS:example.com",
      issuer: { O: "Test CA" },
    }),
  });
  const connect = t.mock.method(tls, "connect", () => {
    queueMicrotask(() => socket.emit("secureConnect"));
    return socket as unknown as tls.TLSSocket;
  });
  return { socket, connect };
}

// Check all DNS answers: a private second address must prevent TLS as well.
test("blocks private and mixed DNS results before opening TLS", async (t) => {
  configureInternalTargets(t);
  const { connect } = mockTlsSocket(t);
  const lookup = t.mock.method(dns, "lookup");
  for (const addresses of [
    [{ address: "127.0.0.1", family: 4 }],
    [{ address: "10.0.0.1", family: 4 }],
    [{ address: "::ffff:127.0.0.1", family: 6 }],
    [{ address: "169.254.169.254", family: 4 }],
    [{ address: "fd00::1", family: 6 }],
    [
      { address: "93.184.215.14", family: 4 },
      { address: "10.0.0.1", family: 4 },
    ],
    [],
  ]) {
    lookup.mock.mockImplementation((async () => addresses) as unknown as typeof dns.lookup);
    const result = await inspectCertificate("example.com:4432");
    assert.equal(result.trusted, false);
    assert.equal(result.validUntil, null);
    assert.match(result.error ?? "", /public/);
  }
  assert.equal(connect.mock.callCount(), 0);
});

// After the DNS/policy check the connection stays bound to the checked IP (no rebinding).
test("pins TLS to the verified IP, uses the port and keeps SNI hostname-only", async (t) => {
  configureInternalTargets(t);
  const lookup = t.mock.method(dns, "lookup", async () => [
    { address: "93.184.215.14", family: 4 },
  ]);
  const { connect, socket } = mockTlsSocket(t);
  const result = await inspectCertificate("example.com:4432");
  assert.equal(result.trusted, true);
  assert.equal(result.error, null);
  assert.deepEqual(lookup.mock.calls[0].arguments, ["example.com", { all: true }]);
  assert.equal(lookup.mock.callCount(), 1);
  assert.deepEqual(connect.mock.calls[0].arguments[0], {
    host: "93.184.215.14",
    servername: "example.com",
    port: 4432,
    rejectUnauthorized: false,
  });
  assert.equal(socket.destroy.mock.callCount(), 1);
});

// The actual certificate and hostname check stays active even with an allowlist.
test("permits only the pinned internal target and still validates certificate identity", async (t) => {
  configureInternalTargets(t, [
    { hostname: "example.com", port: 4432, addresses: ["10.20.30.40"] },
  ]);
  const lookup = t.mock.method(dns, "lookup", async () => [{ address: "10.20.30.40", family: 4 }]);
  const { connect, socket } = mockTlsSocket(t);
  assert.equal((await inspectCertificate("example.com:4432")).trusted, true);
  assert.deepEqual(connect.mock.calls[0].arguments[0], {
    host: "10.20.30.40",
    servername: "example.com",
    port: 4432,
    rejectUnauthorized: false,
  });
  socket.authorized = false;
  assert.equal((await inspectCertificate("example.com:4432")).trusted, false);
  socket.authorized = true;
  socket.getPeerCertificate = () => ({
    valid_from: "Oct 01 00:00:00 2026 GMT",
    valid_to: "Nov 01 00:00:00 2026 GMT",
    subjectaltname: "DNS:other.example",
    issuer: { O: "Test CA" },
  });
  assert.equal((await inspectCertificate("example.com:4432")).trusted, false);
  const callsBefore = connect.mock.callCount();
  assert.equal((await inspectCertificate("example.com")).trusted, false);
  lookup.mock.mockImplementation(async () => [{ address: "10.20.30.41", family: 4 }]);
  assert.equal((await inspectCertificate("example.com:4432")).trusted, false);
  assert.equal(connect.mock.callCount(), callsBefore);
});

// Invalid stored targets must not reach DNS and TLS any more than form input.
test("validates stored targets before DNS and defaults to TLS port 443", async (t) => {
  configureInternalTargets(t);
  const lookup = t.mock.method(dns, "lookup", async () => [
    { address: "93.184.215.14", family: 4 },
  ]);
  const { connect } = mockTlsSocket(t);
  for (const target of [
    "127.0.0.1",
    "example.com:0",
    "example.com:65536",
    "user:pass@example.com",
  ]) {
    assert.equal((await inspectCertificate(target)).trusted, false);
  }
  assert.equal(lookup.mock.callCount(), 0);
  assert.equal(connect.mock.callCount(), 0);
  assert.equal((await inspectCertificate("example.com")).trusted, true);
  assert.equal((connect.mock.calls[0].arguments[0] as tls.ConnectionOptions).port, 443);
});

// New checks reload the GUI rules: saving or revoking needs no process restart.
test("GUI rule additions and revocations apply to the next check without restarting", async (t) => {
  const rules = configureInternalTargets(t);
  t.mock.method(dns, "lookup", async () => [{ address: "10.20.30.40", family: 4 }]);
  const { connect } = mockTlsSocket(t);
  assert.equal((await inspectCertificate("example.com:4432")).trusted, false);
  rules.mock.mockImplementation(async () => [
    { id: "rule", hostname: "example.com", port: 4432, addresses: '["10.20.30.40"]' },
  ]);
  assert.equal((await inspectCertificate("example.com:4432")).trusted, true);
  rules.mock.mockImplementation(async () => []);
  assert.equal((await inspectCertificate("example.com:4432")).trusted, false);
  assert.equal(connect.mock.callCount(), 1);
  assert.equal(rules.mock.callCount(), 3);
});
