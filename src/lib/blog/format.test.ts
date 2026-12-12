import { test } from "node:test";
import assert from "node:assert/strict";
import { pdfSize, relativeTime } from "./format";

const NOW = new Date("2026-12-12T12:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

test("under a minute (or a clock a little ahead) is 'just now'", () => {
  assert.equal(relativeTime(ago(0), NOW), "just now");
  assert.equal(relativeTime(ago(59_000), NOW), "just now");
  assert.equal(relativeTime(ago(-30_000), NOW), "just now");
});

test("minutes, hours and days, rounded down", () => {
  assert.equal(relativeTime(ago(MIN), NOW), "1m ago");
  assert.equal(relativeTime(ago(59 * MIN + 59_000), NOW), "59m ago");
  assert.equal(relativeTime(ago(HOUR), NOW), "1h ago");
  assert.equal(relativeTime(ago(23 * HOUR + 59 * MIN), NOW), "23h ago");
  assert.equal(relativeTime(ago(DAY), NOW), "1d ago");
  assert.equal(relativeTime(ago(6 * DAY + 23 * HOUR), NOW), "6d ago");
});

test("a week or more shows the date", () => {
  assert.equal(relativeTime(ago(7 * DAY), NOW), "5 Dec 2026");
  assert.equal(relativeTime("2026-09-01T10:00:00Z", NOW), "1 Sep 2026");
});

test("an unreadable date gives an empty string, not 'NaN'", () => {
  assert.equal(relativeTime("not a date", NOW), "");
});

test("the date is India's calendar day", () => {
  // 1:00 am IST on 2 Sep is still 1 Sep in UTC.
  assert.equal(relativeTime("2026-09-01T19:30:00Z", NOW), "2 Sep 2026");
});

test("PDF size in decimal megabytes, one place", () => {
  assert.equal(pdfSize(5521137), "5.5 MB");
  assert.equal(pdfSize(940000), "0.9 MB");
});
