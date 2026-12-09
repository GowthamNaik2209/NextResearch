// The signals panel's past-year return and Trend percentile (./panel.ts) against the site's own
// figures (prices/figures.ts priceFigures, financials/trend.ts rankIn): the same number on the same day.
import { test } from "node:test";
import assert from "node:assert/strict";
import { periodStarts, priceFigures } from "@/lib/prices/figures";
import type { StoredBar } from "@/lib/prices/bars";
import { rankIn } from "@/lib/financials/trend";
import { trendByDay, yearReturns } from "./panel";

const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Weekdays from `from` to `to`, less `skip` (holidays). */
function weekdays(from: string, to: string, skip: string[] = []): string[] {
  const out: string[] = [];
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += DAY) {
    const d = new Date(t).getUTCDay();
    const s = iso(t);
    if (d !== 0 && d !== 6 && !skip.includes(s)) out.push(s);
  }
  return out;
}

// A wandering price, the same every run.
const walk = (days: string[], seed: number) => {
  let c = 100 + seed;
  return days.map((t, i) => ({ t, c: (c *= 1 + Math.sin(i * 0.37 + seed) * 0.02) }));
};
const bars = (pts: { t: string; c: number }[]): StoredBar[] => pts.map((p) => ({ t: p.t, o: null, h: null, l: null, c: p.c, v: null }));

// Holidays on and around the year-ago dates, so the calendar year and 252 trading days part ways.
const HOLIDAYS = ["2025-03-14", "2025-03-31", "2025-04-10", "2025-04-14", "2025-04-18", "2025-08-15", "2025-10-02", "2025-10-21", "2025-12-25"];
const NIFTY_DAYS = weekdays("2024-01-01", "2026-12-08", HOLIDAYS);

test("each day's past-year return is priceFigures' 1Y for that day", () => {
  const stocks = [
    walk(NIFTY_DAYS, 1),
    // Listed on 2025-09-01: no 1Y until a year of history, then one.
    walk(NIFTY_DAYS.filter((t) => t >= "2025-09-01"), 2),
    // A three-week halt in 2025: a start date inside it is more than a week from its close.
    walk(NIFTY_DAYS.filter((t) => t < "2025-06-02" || t > "2025-06-23"), 3),
    // Stopped trading on 2026-10-01: no figures once its last close is over six days old.
    walk(NIFTY_DAYS.filter((t) => t <= "2026-10-01"), 4),
  ];
  let compared = 0;
  let filled = 0;
  for (const pts of stocks) {
    const got = yearReturns(NIFTY_DAYS, pts);
    // Every other day (the first year's are blank on both sides).
    for (let i = 0; i < NIFTY_DAYS.length; i += 2) {
      const asOf = NIFTY_DAYS[i];
      const want = priceFigures(bars(pts), asOf, periodStarts(asOf, NIFTY_DAYS))?.ret["1Y"] ?? null;
      assert.equal(got[i], want, `${asOf}`);
      compared++;
      if (want != null) filled++;
    }
  }
  assert.ok(compared > 1400 && filled > 700, `${compared} compared, ${filled} with a figure`);
});

test("a recent listing has no past-year return; a halt across the year-ago date leaves those days blank", () => {
  const listed = walk(NIFTY_DAYS.filter((t) => t >= "2026-03-02"), 5);
  assert.ok(yearReturns(NIFTY_DAYS, listed).every((r) => r == null));
  const halted = walk(NIFTY_DAYS.filter((t) => t < "2025-06-02" || t > "2025-06-23"), 6);
  const r = yearReturns(NIFTY_DAYS, halted);
  // On 2026-06-19 the year-ago date (2025-06-19) falls in the halt: its close before is 2025-05-30, 20 days older.
  assert.equal(r[NIFTY_DAYS.indexOf("2026-06-19")], null);
  assert.notEqual(r[NIFTY_DAYS.indexOf("2026-07-01")], null);
});

test("the percentile is rankIn over every stock's return that day, as the company table ranks f.cagr[0]", () => {
  const days = NIFTY_DAYS;
  const returns = new Map([1, 2, 3, 4, 5, 6, 7].map((s) => [`S${s}`, yearReturns(days, walk(days, s * 1.7))]));
  const trend = trendByDay(days, returns);
  const last = days.length - 1;
  const sorted = [...returns.values()].map((r) => r[last]).filter((r): r is number => r != null).sort((a, b) => a - b);
  assert.equal(sorted.length, 7);
  for (const [t, r] of returns) assert.equal(trend.get(t)!.get(days[last]), rankIn(sorted, r[last]!).pct);
  // A day with under two returns ranks nobody.
  assert.equal(trend.get("S1")!.get(days[0]), undefined);
});
