import { test } from "node:test";
import assert from "node:assert/strict";
import { nextScheduledRun } from "../../src/lib/schedule";

const schedule = {
  scheduleFrequency: "daily",
  scheduleWeekday: 0,
  scheduleTime: "00:00",
  scheduleTimezone: "Europe/Zurich",
};
test("Daily at midnight and weekly on Sunday, strictly after the last run", () => {
  assert.equal(
    nextScheduledRun(schedule, new Date("2026-09-29T10:00Z")).toISOString(),
    "2026-09-29T22:00:00.000Z",
  );
  const weekly = { ...schedule, scheduleFrequency: "weekly" };
  assert.equal(
    nextScheduledRun(weekly, new Date("2026-09-29T10:00Z")).toISOString(),
    "2026-10-03T22:00:00.000Z",
  );
  assert.equal(
    nextScheduledRun(weekly, new Date("2026-10-03T22:00Z")).toISOString(),
    "2026-10-10T22:00:00.000Z",
  );
});
test("Daylight saving time: midnight stays local; gaps are shifted and repeated hours run only once", () => {
  assert.equal(
    nextScheduledRun(schedule, new Date("2026-03-28T23:00Z")).toISOString(),
    "2026-03-29T22:00:00.000Z",
  );
  const halfPastTwo = { ...schedule, scheduleTime: "02:30" };
  assert.equal(
    nextScheduledRun(halfPastTwo, new Date("2026-03-28T23:00Z")).toISOString(),
    "2026-03-29T01:30:00.000Z",
  );
  assert.equal(
    nextScheduledRun(halfPastTwo, new Date("2026-10-24T22:00Z")).toISOString(),
    "2026-10-25T00:30:00.000Z",
  );
  assert.equal(
    nextScheduledRun(halfPastTwo, new Date("2026-10-25T00:30Z")).toISOString(),
    "2026-10-26T01:30:00.000Z",
  );
});
test("UTC and invalid schedules", () => {
  assert.equal(
    nextScheduledRun(
      { ...schedule, scheduleTimezone: "UTC", scheduleTime: "08:15" },
      new Date("2026-12-31T10:00Z"),
    ).toISOString(),
    "2027-01-01T08:15:00.000Z",
  );
  for (const invalid of [
    { scheduleTime: "25:00" },
    { scheduleFrequency: "hourly" },
    { scheduleWeekday: 7 },
    { scheduleTimezone: "invalid" },
  ]) {
    assert.throws(() => nextScheduledRun({ ...schedule, ...invalid }));
  }
});
