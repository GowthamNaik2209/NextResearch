import { test } from "node:test";
import assert from "node:assert/strict";
import { istDay, isRefreshDue, isTradingDay, latestClosedTradingDay, latestDueTradingDay, NSE_HOLIDAY_YEARS, NSE_HOLIDAYS, publishedCutoff } from "./trading-day";

const day = (s: string) => new Date(`${s}T00:00:00Z`);
// An instant given in IST wall-clock time.
const ist = (s: string) => new Date(`${s}+05:30`);
const iso = (d: Date | null | undefined) => d?.toISOString().slice(0, 10) ?? null;

test("istDay uses the Indian calendar date, not the server's", () => {
  assert.equal(iso(istDay(ist("2026-10-23T00:10:00"))), "2026-10-23"); // 18:40 UTC on the 22nd
  assert.equal(iso(istDay(ist("2026-10-22T23:59:00"))), "2026-10-22");
});

test("weekends and NSE holidays are not trading days", () => {
  assert.equal(isTradingDay(day("2026-10-23")), true); // Friday
  assert.equal(isTradingDay(day("2026-10-24")), false); // Saturday
  assert.equal(isTradingDay(day("2026-10-25")), false); // Sunday
  assert.equal(isTradingDay(day("2026-10-20")), false); // Dussehra
  assert.equal(isTradingDay(day("2026-12-25")), false); // Christmas
});

test("a trading day's figures are due from 18:30 IST", () => {
  assert.equal(iso(latestDueTradingDay(ist("2026-10-23T18:29:00"))), "2026-10-22");
  assert.equal(iso(latestDueTradingDay(ist("2026-10-23T18:30:00"))), "2026-10-23");
  assert.equal(iso(latestDueTradingDay(ist("2026-10-23T23:59:00"))), "2026-10-23");
  // Before 18:30 on Thursday the due day is Wednesday.
  assert.equal(iso(latestDueTradingDay(ist("2026-10-22T09:00:00"))), "2026-10-21");
});

test("a trading day's closes and flows are due from 15:45 IST", () => {
  assert.equal(iso(latestClosedTradingDay(ist("2026-10-23T15:44:00"))), "2026-10-22");
  assert.equal(iso(latestClosedTradingDay(ist("2026-10-23T15:45:00"))), "2026-10-23");
  // Between the close and Screener's 18:30: prices are today's, the company figures still yesterday's.
  assert.equal(iso(latestClosedTradingDay(ist("2026-10-23T17:00:00"))), "2026-10-23");
  assert.equal(iso(latestDueTradingDay(ist("2026-10-23T17:00:00"))), "2026-10-22");
  // During market hours: the day before.
  assert.equal(iso(latestClosedTradingDay(ist("2026-10-23T11:00:00"))), "2026-10-22");
  // Weekend and holiday: the last trading day, as the company figures.
  assert.equal(iso(latestClosedTradingDay(ist("2026-10-24T16:00:00"))), "2026-10-23");
  assert.equal(iso(latestClosedTradingDay(ist("2026-10-20T16:00:00"))), "2026-10-19");
});

test("weekends and holidays fall back to the last trading day", () => {
  assert.equal(iso(latestDueTradingDay(ist("2026-10-24T12:00:00"))), "2026-10-23"); // Saturday -> Friday
  assert.equal(iso(latestDueTradingDay(ist("2026-10-26T10:00:00"))), "2026-10-23"); // Monday morning -> Friday
  // Wednesday 21 Oct morning: Tuesday 20th is Dussehra, so Monday 19th.
  assert.equal(iso(latestDueTradingDay(ist("2026-10-21T10:00:00"))), "2026-10-19");
  // Evening of the holiday itself: still Monday.
  assert.equal(iso(latestDueTradingDay(ist("2026-10-20T20:00:00"))), "2026-10-19");
});

test("a refresh is due only when the published date is behind the due trading day", () => {
  const fridayNight = ist("2026-10-23T19:00:00");
  assert.equal(isRefreshDue(day("2026-10-22"), fridayNight), true);
  assert.equal(isRefreshDue(day("2026-10-23"), fridayNight), false);
  assert.equal(isRefreshDue(day("2026-10-23"), ist("2026-10-25T12:00:00")), false); // weekend: nothing new
  assert.equal(isRefreshDue(day("2026-10-22"), ist("2026-10-23T17:00:00")), false); // Friday's not due yet
  assert.equal(isRefreshDue(null, fridayNight), true);
});

test("the cutoff is the latest published run, else the day before the first run, else none", () => {
  assert.equal(iso(publishedCutoff(day("2026-10-22"), day("2026-10-01"))), "2026-10-22");
  assert.equal(iso(publishedCutoff(null, day("2026-10-23"))), "2026-10-22");
  assert.equal(publishedCutoff(null, null), null);
});

test("the NSE holiday list covers the current year", () => {
  // Fails from 1 January of a year nobody has entered: add NSE's circular for it to NSE_HOLIDAYS,
  // then the year to NSE_HOLIDAY_YEARS.
  const year = istDay(new Date()).getUTCFullYear();
  assert.ok(NSE_HOLIDAY_YEARS.has(year), `no NSE holiday list for ${year} in src/lib/financials/trading-day.ts`);
});

test("every year marked complete has a full holiday list, all on weekdays", () => {
  for (const year of NSE_HOLIDAY_YEARS) {
    const days = [...NSE_HOLIDAYS].filter((d) => d.startsWith(`${year}-`));
    assert.ok(days.length >= 10, `${year} has only ${days.length} NSE holidays listed`);
  }
  for (const d of NSE_HOLIDAYS) {
    const wd = day(d).getUTCDay();
    assert.ok(wd !== 0 && wd !== 6, `${d} falls on a weekend (only weekday holidays are listed)`);
  }
});

test("2027 follows NSE's circular: ten weekday holidays, and the days around them trade", () => {
  assert.equal([...NSE_HOLIDAYS].filter((d) => d.startsWith("2027-")).length, 10);
  for (const d of ["2027-01-26", "2027-03-22", "2027-03-26", "2027-04-15", "2027-10-29"]) assert.equal(isTradingDay(day(d)), false, d);
  for (const d of ["2027-01-01", "2027-03-23", "2027-04-16", "2027-10-28", "2027-11-01"]) assert.equal(isTradingDay(day(d)), true, d);
  // 14 and 15 April are both holidays: the evening of the 15th still looks back to the 13th.
  assert.equal(iso(latestDueTradingDay(ist("2027-04-15T20:00:00"))), "2027-04-13");
});
