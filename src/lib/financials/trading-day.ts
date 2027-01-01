// When the company table is due for a refresh, and which snapshot the app shows. Pure (no I/O), so
// the app, the refresh script and the tests share one definition.
//
// Dates are IST trading days stored at UTC midnight, like KpiSnapshot.asOf: "23 Oct 2026" is
// 2026-10-23T00:00:00Z whatever the server's time zone.

import { istDayUtc, istMinutes } from "../ist";

const DAY_MS = 86_400_000;

// NSE closes at 15:30 IST; Screener's pages reliably carry the day's close by about 18:00. Figures
// for trading day D are due from 18:30 IST on D.
export const DUE_MINUTES_IST = 18 * 60 + 30;

// The day's closes from Yahoo and NSE's evening files (FII/DII, participant OI, deals) don't wait on
// Screener: prices and flows for trading day D are due from 15:45 IST on D, a quarter of an hour
// after the close, so the index job, the price top-up and the jobs after it run in the afternoon.
export const CLOSE_DUE_MINUTES_IST = 15 * 60 + 45;

// NSE equity trading holidays falling on weekdays (NSE's published calendar). A missing entry is
// not harmless: the financials run dates the previous close on the holiday, NSDL flows map to it and
// the signals' week and month ends drift. Add each year's list when NSE publishes its circular
// (mid-December), then add the year to NSE_HOLIDAY_YEARS; trading-day.test.ts fails once the
// current year is missing from it.
export const NSE_HOLIDAYS = new Set([
  // 2026
  "2026-01-15", // Municipal Corporation Election - Maharashtra
  "2026-01-26", // Republic Day
  "2026-03-03", // Holi
  "2026-03-26", // Shri Ram Navami
  "2026-03-31", // Shri Mahavir Jayanti
  "2026-04-03", // Good Friday
  "2026-04-14", // Dr. Baba Saheb Ambedkar Jayanti
  "2026-05-01", // Maharashtra Day
  "2026-05-28", // Bakri Id
  "2026-06-26", // Muharram
  "2026-09-14", // Ganesh Chaturthi
  "2026-10-02", // Mahatma Gandhi Jayanti
  "2026-10-20", // Dussehra
  "2026-11-10", // Diwali Balipratipada
  "2026-11-24", // Prakash Gurpurb Sri Guru Nanak Dev
  "2026-12-25", // Christmas
  // 2027: NSE circular CMTR/78111 of 22 Dec 2026 (its other nine holidays fall on weekends)
  "2027-01-26", // Republic Day
  "2027-03-10", // Id-Ul-Fitr (Ramadan Eid)
  "2027-03-22", // Holi
  "2027-03-26", // Good Friday
  "2027-04-14", // Dr. Baba Saheb Ambedkar Jayanti
  "2027-04-15", // Shri Ram Navami
  "2027-04-19", // Shri Mahavir Jayanti
  "2027-05-17", // Bakri Id
  "2027-06-16", // Muharram
  "2027-10-29", // Diwali Laxmi Pujan (only the short Muhurat session)
]);

/** Years whose full NSE holiday list is in NSE_HOLIDAYS (not just the fixed dates). */
export const NSE_HOLIDAY_YEARS: ReadonlySet<number> = new Set([2026, 2027]);

const warnedYears = new Set<number>();
const FIRST_LISTED_YEAR = Math.min(...NSE_HOLIDAY_YEARS);
/** Logs once per process per year when a year from the first listed one on has no full holiday list. */
function warnIfYearMissing(day: Date): void {
  const y = day.getUTCFullYear();
  if (y < FIRST_LISTED_YEAR || NSE_HOLIDAY_YEARS.has(y) || warnedYears.has(y)) return;
  warnedYears.add(y);
  console.warn(`trading-day: no NSE holiday list for ${y}; holidays count as trading days. Add it to NSE_HOLIDAYS (src/lib/financials/trading-day.ts).`);
}

const iso = (day: Date) => day.toISOString().slice(0, 10);

/** The IST calendar date of `now`, at UTC midnight. */
export function istDay(now: Date): Date {
  return new Date(istDayUtc(now.getTime()));
}

/** A weekday that is not an NSE holiday (`day` at UTC midnight). */
export function isTradingDay(day: Date): boolean {
  const wd = day.getUTCDay();
  if (wd === 0 || wd === 6) return false;
  warnIfYearMissing(day);
  return !NSE_HOLIDAYS.has(iso(day));
}

/** The latest trading day due by `now` when a day is due from `dueMinutes` IST (on or before today, IST). */
function latestTradingDayFrom(now: Date, dueMinutes: number): Date {
  let day = istDay(now);
  if (!(isTradingDay(day) && istMinutes(now.getTime()) >= dueMinutes)) day = new Date(day.getTime() - DAY_MS);
  while (!isTradingDay(day)) day = new Date(day.getTime() - DAY_MS);
  return day;
}

/** The latest trading day whose company figures (Screener) are due by `now` (on or before today, IST). */
export function latestDueTradingDay(now: Date): Date {
  return latestTradingDayFrom(now, DUE_MINUTES_IST);
}

/** The latest trading day whose closes and NSE flow figures are due by `now`: today from 15:45 IST. */
export function latestClosedTradingDay(now: Date): Date {
  return latestTradingDayFrom(now, CLOSE_DUE_MINUTES_IST);
}

/** True when the published figures are older than the latest trading day that is due. */
export function isRefreshDue(published: Date | null, now: Date): boolean {
  return published === null || published.getTime() < latestDueTradingDay(now).getTime();
}

/**
 * The newest snapshot date the app may show. The latest PUBLISHED run's date; with no published run
 * but a run under way, the day before the earliest run (its writes stay hidden until it publishes);
 * with no runs at all, null: every company's latest snapshot (the behaviour before runs existed).
 */
export function publishedCutoff(latestPublished: Date | null, earliestRun: Date | null): Date | null {
  if (latestPublished) return latestPublished;
  if (earliestRun) return new Date(earliestRun.getTime() - DAY_MS);
  return null;
}
