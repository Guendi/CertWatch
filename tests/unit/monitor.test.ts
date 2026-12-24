import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultSettings } from "../../src/lib/settings-defaults";
import {
  formatReportDate,
  isExpiring,
  remainingLifetime,
  reportHtml,
  reportText,
} from "../../src/lib/certificate-report";
import { runScheduledCheck } from "../../src/lib/scheduler";
import { sendReport } from "../../src/lib/mail-report";
import { mailFailure } from "../../src/lib/mail";
import { db } from "../../src/lib/db";
import nodemailer from "nodemailer";
import { checkDomains } from "../../src/lib/monitor";
import { failureReason, observeSchedulerHealth, writeLog } from "../../src/lib/audit";
import { mockAddressLookup, replaceMethod } from "./db-mock";

test("A failed check logs source, IP and cause and passes the error on", async (t) => {
  const log = replaceMethod(t, db.auditLog, "create", async () => ({}));
  replaceMethod(t, db.domain, "findMany", async () => {
    throw new Error("Database unreachable");
  });
  await assert.rejects(
    checkDomains(undefined, { source: "manual", ipAddress: "192.0.2.10" }),
    /Database unreachable/,
  );
  const calls = log.mock.calls as unknown as {
    arguments: [
      {
        data: { event: string; message: string; source: string; ipAddress: string; level: string };
      },
    ];
  }[];
  const failure = calls.find((call) => call.arguments[0].data.event === "check.failed")!
    .arguments[0].data;
  assert.equal(failure.source, "manual");
  assert.equal(failure.ipAddress, "192.0.2.10");
  assert.equal(failure.level, "error");
  assert.match(failure.message, /Database unreachable/);
});

test("A missing scheduler heartbeat is deduplicated, disabled and active workers are not reported", async (t) => {
  let settings = {
    schedulerEnabled: true,
    schedulerHeartbeatAt: new Date(0),
    nextRunAt: new Date(1),
  };
  replaceMethod(t, db.settings, "findUnique", async () => settings);
  const log = replaceMethod(t, db.auditLog, "upsert", async () => ({}));
  await observeSchedulerHealth();
  await observeSchedulerHealth();
  const calls = log.mock.calls as unknown as { arguments: [{ where: { eventKey: string } }] }[];
  assert.equal(calls[0].arguments[0].where.eventKey, calls[1].arguments[0].where.eventKey);
  settings = { ...settings, schedulerEnabled: false };
  await observeSchedulerHealth();
  settings = { ...settings, schedulerEnabled: true, schedulerHeartbeatAt: new Date() };
  await observeSchedulerHealth();
  assert.equal(log.mock.callCount(), 2);
});

test("An audit failure falls back to stderr; Prisma errors contain no queries", async (t) => {
  replaceMethod(t, db.auditLog, "create", async () => {
    throw new Error("offline");
  });
  const stderr = t.mock.method(console, "error", () => {});
  await writeLog({
    source: "scheduler",
    level: "error",
    event: "scheduler.failed",
    message: "Connection failed",
  });
  assert.equal(stderr.mock.callCount(), 1);
  assert.match(JSON.stringify(stderr.mock.calls[0].arguments), /scheduler.failed/);
  const error = Object.assign(new Error("secret-password in query"), {
    name: "PrismaClientKnownRequestError",
    code: "P1001",
  });
  assert.equal(failureReason(error), "Error code: P1001");
});

test("The scheduler checks only due, enabled schedules and reserves the next run", async (t) => {
  replaceMethod(t, db.auditLog, "create", async () => ({}));
  let settings = {
    ...defaultSettings,
    id: 1,
    nextRunAt: null as Date | null,
    schedulerEnabled: false,
  };
  replaceMethod(t, db.settings, "findUnique", async () => settings);
  const reserve = replaceMethod(t, db.settings, "updateMany", async () => ({ count: 1 }));
  const finish = replaceMethod(t, db.settings, "update", async () => settings);
  const domains = replaceMethod(t, db.domain, "findMany", async () => []);
  // One query for the domains to check and one for their new results.
  const QUERIES_PER_RUN = 2;
  assert.equal(await runScheduledCheck(), false);
  settings = { ...settings, schedulerEnabled: true, nextRunAt: new Date(Date.now() + 60000) };
  assert.equal(await runScheduledCheck(), false);
  assert.equal(domains.mock.callCount(), 0);
  settings.nextRunAt = new Date(0);
  assert.equal(await runScheduledCheck(), true);
  assert.equal(reserve.mock.callCount(), 1);
  assert.equal(domains.mock.callCount(), QUERIES_PER_RUN);
  assert.equal(finish.mock.callCount(), 1);
  reserve.mock.mockImplementation(async () => ({ count: 0 }));
  assert.equal(await runScheduledCheck(), false);
  assert.equal(domains.mock.callCount(), QUERIES_PER_RUN);
});

test("Only a scheduled check sends a warning email, a check by hand does not", async (t) => {
  const expiring = {
    id: "1",
    hostname: "expiring.example",
    validUntil: new Date(Date.now() + 5 * 86400000),
    checkedAt: null,
    error: null,
  };
  replaceMethod(t, db.auditLog, "create", async () => ({}));
  replaceMethod(t, db.domain, "updateMany", async () => ({ count: 1 }));
  replaceMethod(t, db.domain, "findMany", async () => [expiring]);
  const settings = {
    ...defaultSettings,
    schedulerEnabled: true,
    nextRunAt: new Date(0),
    smtpHost: "smtp.example.com",
    mailFrom: "from@example.com",
    mailTo: "to@example.com",
  };
  replaceMethod(t, db.settings, "findUnique", async () => settings);
  replaceMethod(t, db.settings, "updateMany", async () => ({ count: 1 }));
  replaceMethod(t, db.settings, "update", async () => settings);
  // Only the mail server may use the private address: the certificate check opens no connection.
  mockAddressLookup(
    t,
    ["10.0.0.1"],
    [{ hostname: "smtp.example.com", port: 587, addresses: ["10.0.0.1"] }],
  );
  const subjects: string[] = [];
  t.mock.method(nodemailer, "createTransport", () => ({
    sendMail: async (message: { to: string; subject: string }) => {
      subjects.push(message.subject);
      return { accepted: [message.to] };
    },
    close: () => {},
  }));

  await checkDomains("1", { source: "manual" });
  await checkDomains(undefined, { source: "manual" });
  assert.deepEqual(subjects, []);

  assert.equal(await runScheduledCheck(), true);
  assert.equal(subjects.length, 1);
  assert.match(subjects[0], /expiring\.example/);
});

test("Sending a report passes recipient and all domains to SMTP and closes the connection", async (t) => {
  replaceMethod(t, db.settings, "findUnique", async () => ({
    ...defaultSettings,
    smtpHost: "smtp.example.com",
    mailFrom: "from@example.com",
    mailTo: "to@example.com",
  }));
  replaceMethod(t, db.domain, "findMany", async () => [
    { hostname: "one.example", validUntil: new Date("2026-12-01Z"), checkedAt: null, error: null },
    { hostname: "two.example", validUntil: null, checkedAt: null, error: null },
  ]);
  const sent: { to: string; text: string }[] = [];
  let closed = false;
  mockAddressLookup(t);
  t.mock.method(nodemailer, "createTransport", () => ({
    sendMail: async (message: { to: string; text: string }) => {
      sent.push(message);
      return { accepted: [message.to] };
    },
    close: () => {
      closed = true;
    },
  }));
  await sendReport();
  assert.equal(sent[0].to, "to@example.com");
  assert.match(sent[0].text, /one.example\nExpiry: 01\/12\/2026/);
  assert.match(sent[0].text, /two.example\nExpiry: Unknown/);
  assert.equal(closed, true);
});

test("Warning below the threshold, also for expired certificates", () => {
  const now = Date.UTC(2026, 0, 1);
  assert.equal(isExpiring(new Date(now + 30 * 86400000), 30, now), false);
  assert.equal(isExpiring(new Date(now + 30 * 86400000 - 1), 30, now), true);
  assert.equal(isExpiring(new Date(now - 1), 30, now), true);
  assert.equal(isExpiring(null, 30, now), false);
});

test("SMTP errors are understandable and reveal no server responses or passwords", () => {
  /** English text of the error as it appears in the log. */
  const message = (error: unknown, host?: string) => mailFailure(error, host).message;
  const authError = { code: "EAUTH", response: "secret-password" };

  assert.match(message(authError, "smtp-mail.outlook.com"), /OAuth2/);
  assert.doesNotMatch(message(authError, "smtp-mail.outlook.com"), /secret-password/);
  assert.match(message(authError), /sign-in failed/);
  assert.doesNotMatch(message(authError), /secret-password/);
  assert.match(message({ code: "ETIMEDOUT" }), /Timeout/);
  assert.match(message({ code: "EENVELOPE" }), /sender or recipient/);
});

test("The report lists every domain, expiry date and missing checks", () => {
  const text = reportText([
    {
      hostname: "example.com",
      validUntil: new Date("2026-12-01Z"),
      checkedAt: new Date("2026-09-29Z"),
      error: null,
    },
    { hostname: "unknown.example", validUntil: null, checkedAt: null, error: "Unreachable" },
  ]);
  assert.match(text, /example.com\nExpiry: 01\/12\/2026/);
  assert.match(
    text,
    /unknown.example\nExpiry: Unknown\nLast check: Not checked yet\nRemaining validity: Unknown\nGroup: \nError: Unreachable/,
  );
  assert.equal(reportText([]), "No domains available.");
});

/** Checks day boundaries and escaped HTML output of the mail reports. */
test("Reports show remaining validity and warning status", () => {
  const now = Date.UTC(2026, 9, 1);
  assert.equal(remainingLifetime(null, now), "Unknown");
  assert.equal(remainingLifetime(new Date(now + 1), now), "1 day");
  assert.equal(remainingLifetime(new Date(now), now), "Expired today");
  assert.equal(remainingLifetime(new Date(now - 86400000), now), "Expired 1 day ago");
  const domains = [
    {
      hostname: "<example>",
      groupName: null,
      validUntil: new Date(now + 5 * 86400000),
      checkedAt: null,
      error: null,
    },
  ];
  const html = reportHtml(domains, { now, warningDays: 10, title: "Scheduler report" });
  assert.match(html, /Remaining validity/);
  assert.match(html, /5 days/);
  assert.match(html, /Expiring soon/);
  assert.match(html, /Scheduler report/);
  assert.match(html, /<th[^>]*>Group<\/th>/);
  assert.match(html, /<\/td><\/tr>/);
  const headers = ["Domain", "Expiry", "Last check", "Remaining validity", "Status", "Group"];
  const headerPositions = headers.map((header) => html.indexOf(`>${header}</th>`));
  assert.deepEqual(
    headerPositions,
    [...headerPositions].sort((first, second) => first - second),
  );
  assert.match(html, /<td[^>]*><\/td><\/tr>/);
  assert.match(html, /&lt;example&gt;/);
  assert.doesNotMatch(html, /<example>/);
  assert.match(reportText(domains, { now }), /Remaining validity: 5 days/);
});

/** Ensures two-digit day and month values in all report formats. */
test("Report dates use the format DD/MM/YYYY", () => {
  const date = new Date("2026-10-01T12:00:00Z");
  assert.equal(formatReportDate(date, "Unknown"), "01/10/2026");
  assert.equal(formatReportDate(null, "Unknown"), "Unknown");
});
