// The covered-stock panel's past-year return and its Trend percentile, day by day (./data.ts builds
// the panel from the price store). Measured exactly as every other "1Y" on the site is
// (src/lib/prices/figures.ts priceFigures), so on the last close the panel's percentile is the one
// the pop-up, company page and baskets show (the company table's f.trend, ranked over f.cagr[0]):
// - the end is the stock's last close on or before the day, none when that close is more than
//   MAX_QUOTE_AGE_DAYS older (its series had stopped);
// - the start is its last close on or before the day the 1Y range starts (the Nifty's first trading
//   day inside the 366 days back, as the 1Y chart starts), none when that close is more than
//   MAX_GAP_DAYS older (listed within the year, or a long halt).
// A count of 252 trading days, as the panel used before, lands a day or two off that around
// holidays, which moved a percentile by a point or two against every other page.
// Pure (no I/O), so it is unit-tested against priceFigures.
import { MAX_QUOTE_AGE_DAYS } from "@/lib/live/freshness";
import { rankIn } from "@/lib/financials/trend";
import { MAX_GAP_DAYS, YEAR_DAYS, daysBack } from "@/lib/prices/figures";

const DAY = 86_400_000;
const ms = (day: string) => Date.parse(`${day}T00:00:00Z`);

/**
 * A stock's past-year return (%) on each of `days` (the Nifty 50's trading days, oldest first) from
 * its daily closes `pts` (oldest first, as the store's daily chart gives them), null where the
 * history doesn't cover the year.
 */
export function yearReturns(days: string[], pts: { t: string; c: number }[]): (number | null)[] {
  const out: (number | null)[] = new Array(days.length).fill(null);
  // Both ends only move forward as the days do (a year before a later day is never earlier).
  let end = -1;
  let start = -1;
  // The Nifty's first trading day inside the 1Y range (needs a day before the range: else none).
  let first = 0;
  for (let i = 0; i < days.length; i++) {
    const day = days[i];
    const edge = daysBack(day, YEAR_DAYS);
    while (first < days.length && days[first] < edge) first++;
    if (first === 0 || first > i) continue;
    const from = days[first];
    while (end + 1 < pts.length && pts[end + 1].t <= day) end++;
    while (start + 1 < pts.length && pts[start + 1].t <= from) start++;
    if (end < 0 || start < 0 || start >= end) continue;
    const e = pts[end];
    const b = pts[start];
    if (!(e.c > 0) || !(b.c > 0)) continue;
    if (ms(day) - ms(e.t) > MAX_QUOTE_AGE_DAYS * DAY) continue;
    if (ms(from) - ms(b.t) > MAX_GAP_DAYS * DAY) continue;
    out[i] = (e.c / b.c - 1) * 100;
  }
  return out;
}

/**
 * Each stock's Trend percentile on each day it has a past-year return: that return ranked among
 * every stock's with one that day (rankIn, as the company table's withTrend ranks f.cagr[0]).
 * `returns`: yearReturns by ticker, all on the same days.
 */
export function trendByDay(days: string[], returns: Map<string, (number | null)[]>): Map<string, Map<string, number>> {
  const out = new Map<string, Map<string, number>>([...returns.keys()].map((t) => [t, new Map()]));
  for (let i = 0; i < days.length; i++) {
    const that: { t: string; r: number }[] = [];
    for (const [t, rs] of returns) {
      const r = rs[i];
      if (r != null) that.push({ t, r });
    }
    if (that.length < 2) continue;
    const sorted = that.map((x) => x.r).sort((a, b) => a - b);
    for (const { t, r } of that) out.get(t)!.set(days[i], rankIn(sorted, r).pct);
  }
  return out;
}
