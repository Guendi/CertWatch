import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import dns from "node:dns/promises";
import nodemailer from "nodemailer";
import type { Settings } from "../../src/generated/prisma/client";
import { sendMail } from "../../src/lib/mail";
import { callArgument, mockAddressLookup, replaceMethod } from "./db-mock";

interface SentMail {
  to: string;
  subject: string;
  text: string;
}

const SMTP_SETTINGS = {
  mailProvider: "smtp",
  smtpHost: "smtp.example.ch",
  smtpPort: 587,
  smtpSecure: false,
  smtpUser: "",
  smtpPassword: "",
  mailFrom: "certwatch@example.ch",
  mailTo: "team@example.ch",
} as Settings;

interface TransportOptions {
  host: string;
  tls?: { servername: string };
}

/** Replaces the SMTP transport so that nothing is sent, and collects the connection options. */
function captureTransport(t: TestContext, sent: SentMail[] = []) {
  return replaceMethod(t, nodemailer, "createTransport", () => ({
    sendMail: async (mail: SentMail) => {
      sent.push(mail);
      return { accepted: [mail.to] };
    },
    close: () => undefined,
  }));
}

/** Publicly reachable SMTP server; returns the mails handed over. */
function captureSmtp(t: TestContext) {
  const sent: SentMail[] = [];
  mockAddressLookup(t);
  captureTransport(t, sent);
  return sent;
}

test("Without a specific recipient the mail goes to the recipient from the settings", async (t) => {
  const sent = captureSmtp(t);

  await sendMail(SMTP_SETTINGS, "Report", "Content");

  assert.deepEqual(
    sent.map((mail) => mail.to),
    ["team@example.ch"],
  );
});

test("A specified recipient replaces the one from the settings", async (t) => {
  const sent = captureSmtp(t);

  await sendMail(SMTP_SETTINGS, "Password", "Content", undefined, "anna@example.ch");

  assert.deepEqual(
    sent.map((mail) => mail.to),
    ["anna@example.ch"],
  );
});

test("Without any recipient nothing is sent", async (t) => {
  const sent = captureSmtp(t);

  await assert.rejects(sendMail({ ...SMTP_SETTINGS, mailTo: "" }, "Report", "Content"), {
    key: "mailError.smtpMissing",
  });

  assert.equal(sent.length, 0);
});

test("The connection uses the checked IP, the certificate must match the hostname", async (t) => {
  mockAddressLookup(t, ["93.184.215.14"]);
  const transport = captureTransport(t);

  await sendMail(SMTP_SETTINGS, "Report", "Content");

  const { host, tls } = callArgument<TransportOptions>(transport);
  assert.equal(host, "93.184.215.14");
  assert.deepEqual(tls, { servername: "smtp.example.ch" });
});

test("An internal mail server that is not allowed is not contacted", async (t) => {
  const transport = captureTransport(t);

  for (const address of ["127.0.0.1", "192.168.1.10", "169.254.169.254", "fd00::1"]) {
    mockAddressLookup(t, [address]);
    await assert.rejects(sendMail(SMTP_SETTINGS, "Report", "Content"), {
      key: "mailError.smtpAddressNotAllowed",
    });
  }

  assert.equal(transport.mock.callCount(), 0);
});

test('A mail server allowed under "Internal targets" is permitted, but only on the allowed port', async (t) => {
  const internalTarget = { hostname: "smtp.example.ch", port: 587, addresses: ["192.168.1.10"] };
  mockAddressLookup(t, ["192.168.1.10"], [internalTarget]);
  const transport = captureTransport(t);

  await sendMail({ ...SMTP_SETTINGS, smtpHost: "SMTP.Example.ch." }, "Report", "Content");
  await assert.rejects(sendMail({ ...SMTP_SETTINGS, smtpPort: 25 }, "Report", "Content"), {
    key: "mailError.smtpAddressNotAllowed",
  });

  assert.equal(transport.mock.callCount(), 1);
  assert.equal(callArgument<TransportOptions>(transport).host, "192.168.1.10");
});

test("An unknown hostname is reported as a DNS error", async (t) => {
  mockAddressLookup(t);
  replaceMethod(t, dns, "lookup", async () => {
    throw Object.assign(new Error("getaddrinfo ENOTFOUND"), { code: "ENOTFOUND" });
  });

  await assert.rejects(sendMail(SMTP_SETTINGS, "Report", "Content"), { key: "mailError.smtpDns" });
});
