import { test } from "node:test";
import assert from "node:assert/strict";
import type { ChartRange } from "@/lib/live/yahoo";
import { STORE_DAYS, type StoredBar } from "./bars";
import { batchWindowDays, chartOf, shapeStored, storedChartFrom, windowCovers, type Loaded } from "./shape";

const DAY = 86_400_000;
const RANGES: ChartRange[] = ["1M", "6M", "1Y", "2Y", "3Y", "5Y"];

// Weekday closes from `from` to `to`, a gentle zigzag; `drop` scales every close before that day
// (a demerger Yahoo left unadjusted).
function weekdays(from: string, to: string, drop?: { day: string; factor: number }): StoredBar[] {
  const out: StoredBar[] = [];
  for (let d = Date.parse(`${from}T00:00:00Z`); d <= Date.parse(`${to}T00:00:00Z`); d += DAY) {
    const wd = new Date(d).getUTCDay();
    if (wd === 0 || wd === 6) continue;
    const t = new Date(d).toISOString().slice(0, 10);
    const c = (100 + (out.length % 7) * 1.5 + out.length * 0.01) * (drop && t < drop.day ? 1 / drop.factor : 1);
    out.push({ t, o: null, h: null, l: null, c, v: null });
  }
  return out;
}

// The rows a database read of `day >= windowFrom` returns (a date column compared at UTC midnight).
const fromWindow = (bars: StoredBar[], windowFrom: number) => bars.filter((b) => Date.parse(`${b.t}T00:00:00Z`) >= windowFrom);

// What the single-stock read loads: the store's whole span back from `now`.
const wholeSpan = (bars: StoredBar[], now: number) => fromWindow(bars, now - STORE_DAYS * DAY);

const series = (bars: StoredBar[], source = "LT.NS"): Loaded => ({ source, exchange: "NSE", bars });

// Thu 3 Dec 2026 (mid-session), the last close Wed 2 Dec.
const NOW = Date.parse("2026-12-03T09:18:00Z");
const CASES: { key: string; got: Loaded; why: string }[] = [
  { key: "PLAINCO", got: series(weekdays("2019-01-01", "2026-12-02")), why: "a long Yahoo history" },
  { key: "TECHERA", got: series(weekdays("2019-01-01", "2026-12-02"), "screener"), why: "a Screener closes-only series" },
  { key: "TMPV", got: series(weekdays("2019-01-01", "2026-12-02")), why: "a history cut by HISTORY_FROM (14 Oct 2025)" },
  { key: "STLTECH", got: series(weekdays("2019-01-01", "2026-12-02", { day: "2025-04-24", factor: 0.7247 })), why: "an unadjusted demerger (24 Apr 2025)" },
  { key: "NEWLIST", got: series(weekdays("2026-11-20", "2026-12-02")), why: "listed inside 1M" },
  { key: "MIDLIST", got: series(weekdays("2025-03-10", "2026-12-02")), why: "listed inside 2Y (daily bars on the weekly ranges)" },
  { key: "ONEBAR", got: series(weekdays("2026-12-02", "2026-12-02")), why: "a single bar (no chart)" },
];

test("the single-stock path is shape then chart", () => {
  for (const { key, got } of CASES) {
    for (const r of RANGES) {
      const s = shapeStored(key, r, got);
      assert.deepEqual(storedChartFrom(key, r, got), s ? chartOf(r, s) : null, `${key} ${r}`);
    }
  }
});

test("a batched read of only the range's window charts every range as the whole series does", () => {
  for (const { key, got, why } of CASES) {
    const whole = series(wholeSpan(got.bars, NOW), got.source);
    for (const r of RANGES) {
      const days = batchWindowDays(r)!;
      const windowFrom = NOW - days * DAY;
      const windowed = series(fromWindow(got.bars, windowFrom), got.source);
      const lastT = windowed.bars[windowed.bars.length - 1].t;
      assert.equal(windowCovers(r, days, windowFrom, lastT), true, `${key} ${r} (${why}) covered`);
      // The window really is shorter than the whole span (else the test proves nothing); 5Y's is
      // within two days of it.
      if (key === "PLAINCO" && r !== "5Y") assert.ok(windowed.bars.length < whole.bars.length, `${r} window shorter`);
      assert.deepEqual(storedChartFrom(key, r, windowed), storedChartFrom(key, r, whole), `${key} ${r} (${why})`);
    }
  }
  // Weekly bars on 3Y/5Y end on the last trading day, as Yahoo's do.
  const five = storedChartFrom("PLAINCO", "5Y", series(fromWindow(CASES[0].got.bars, NOW - batchWindowDays("5Y")! * DAY)))!;
  assert.equal(five.points[five.points.length - 1].t, "2026-12-02");
  assert.equal(five.points[five.points.length - 2].t, "2026-11-30");
});

test("a series lagging the clock by the most a fresh one may still fits the window", () => {
  // Last close Fri 27 Nov, read at midnight Thu 3 Dec: six days, the most MAX_QUOTE_AGE_DAYS allows.
  const now = Date.parse("2026-12-03T00:00:00Z");
  const bars = weekdays("2019-01-01", "2026-11-27");
  for (const r of RANGES) {
    const days = batchWindowDays(r)!;
    const windowed = series(fromWindow(bars, now - days * DAY));
    assert.equal(windowCovers(r, days, now - days * DAY, "2026-11-27"), true, r);
    assert.deepEqual(storedChartFrom("PLAINCO", r, windowed), storedChartFrom("PLAINCO", r, series(wholeSpan(bars, now))), r);
  }
});

test("a window that may have cut the range is reported, so the stock is read on its own", () => {
  // A series whose bars stop well before the window's end (its last day older than any fresh one).
  const days = batchWindowDays("1Y")!;
  assert.equal(windowCovers("1Y", days, NOW - days * DAY, "2026-11-10"), false);
  // The store's whole span is the single-stock read itself.
  assert.equal(windowCovers("1Y", STORE_DAYS, NOW - STORE_DAYS * DAY, "2020-01-01"), true);
  // "All" has no fixed start: the store doesn't serve it, batched or not.
  assert.equal(batchWindowDays("MAX"), null);
});
