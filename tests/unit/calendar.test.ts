import { test } from "node:test";
import assert from "node:assert/strict";
import { secretReminderIcs } from "../../src/lib/calendar";
import { createTranslator } from "../../src/lib/i18n/translate";

const base = {
  clientId: "11111111-2222-3333-4444-555555555555",
  settingsUrl: "https://certwatch.example.ch/mail",
};

test("Calendar entry is 30 days before expiry and valid iCalendar", () => {
  const ics = secretReminderIcs({
    ...base,
    expiresAt: new Date("2027-03-31T00:00:00Z"),
    now: new Date("2026-10-02T08:00:00Z"),
  });
  // Join folded lines (RFC 5545) again for text comparisons.
  const unfolded = ics.replace(/\r\n /g, "");
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /\r\nEND:VCALENDAR\r\n$/);
  assert.match(ics, /\r\nDTSTART;VALUE=DATE:20270301\r\n/);
  assert.match(ics, /\r\nDTEND;VALUE=DATE:20270302\r\n/);
  assert.match(ics, /\r\nUID:certwatch-microsoft-secret-20270331@certwatch\r\n/);
  assert.match(ics, /BEGIN:VALARM/);
  // Line breaks in the description are escaped, no line is longer than 75 bytes.
  assert.match(unfolded, /expires 31\/03\/2027\)/);
  assert.match(unfolded, /expires on 31\/03\/2027\.\\nClient ID: 1111/);
  for (const line of ics.split("\r\n")) assert.ok(Buffer.byteLength(line, "utf8") <= 75, line);
});

test("Shortly before or after expiry the entry reminds today at the earliest", () => {
  const ics = secretReminderIcs({
    ...base,
    expiresAt: new Date("2026-10-10T00:00:00Z"),
    now: new Date("2026-10-02T23:30:00Z"),
  });
  assert.match(ics, /\r\nDTSTART;VALUE=DATE:20261002\r\n/);
});

test("Calendar entry follows the interface language", () => {
  const ics = secretReminderIcs({
    ...base,
    expiresAt: new Date("2027-03-31T00:00:00Z"),
    now: new Date("2026-10-02T08:00:00Z"),
    t: createTranslator("de"),
  });
  const unfolded = ics.replace(/\r\n /g, "");

  assert.match(
    unfolded,
    /SUMMARY:CertWatch: Microsoft-Client-Secret erneuern \(Ablauf 31\.03\.2027\)/,
  );
  assert.match(unfolded, /läuft am 31\.03\.2027 ab\.\\nClient-ID: 1111/);
  assert.match(ics, /PRODID:-\/\/CertWatch\/\/Secret Reminder\/\/DE/);
});
