// Pure half of reading the price store (./store.ts does the I/O): a range's chart cut from a
// series' stored daily bars. One stock read on its own (./store.ts storedChart) and many read
// together (./batch.ts startBatch, via store.ts startStoredChartsBatch) go through the same steps
// here, so they answer the same. No I/O, so it is
// unit-tested.
import { MAX_QUOTE_AGE_DAYS } from "@/lib/live/freshness";
import { HISTORY_FROM, type ChartData, type ChartRange, type Exchange } from "@/lib/live/yahoo";
import { adjustDemergers } from "@/lib/live/demergers";
import { rangeInterval, rollUp, sinceDays, STORE_DAYS, storedRange, toPoints, type StoredBar } from "./bars";

const DAY = 86_400_000;

/** A series as read from the store: where its bars come from, and its daily bars in day order. */
export type Loaded = { source: string; exchange: Exchange; bars: StoredBar[] };
export type Shaped = Loaded & { interval: "1d" | "1wk" | "1mo"; lastDay: string | null };

/**
 * A range's bars cut from a series' stored daily bars, or null (a range the store doesn't serve,
 * or fewer than two bars). `dailyOnly`: no weekly roll-up.
 */
export function shapeStored(key: string, range: ChartRange, got: Loaded, dailyOnly = false): Shaped | null {
  const r0 = storedRange(range);
  const r = r0 && dailyOnly ? { ...r0, interval: "1d" as const } : r0;
  if (!r) return null;
  // Corporate actions that make earlier prices a different security (as the Yahoo charts cut them).
  const from = HISTORY_FROM[key];
  // Demergers Yahoo left unadjusted (Screener's closes already are), scaled on the daily bars so
  // the weekly roll-up is exact.
  // The range runs back from the series' own last close, not from the clock: a backtest worked out
  // in the evening (the stored period figures) and one at noon the next day read the same days.
  const lastT = got.bars[got.bars.length - 1]?.t;
  const kept = sinceDays(from ? got.bars.filter((b) => b.t >= from) : got.bars, r.days, lastT ? Date.parse(`${lastT}T00:00:00Z`) : Date.now());
  const daily = got.source === "screener" ? kept : adjustDemergers(key, kept, "1d");
  // A history starting inside a weekly range (a recent listing, or the cut) stays daily, so it
  // starts on its first day's close as Yahoo's charts do (bars.ts rangeInterval).
  const interval = daily.length ? rangeInterval(range, r.interval, daily[0].t, lastT ? Date.parse(`${lastT}T00:00:00Z`) : Date.now()) : r.interval;
  // A week or month starting before the cut is left out whole, as Yahoo's bars are.
  const bars = rollUp(daily, interval).filter((b) => !from || b.t >= from);
  return bars.length >= 2 ? { ...got, bars, interval, lastDay: daily[daily.length - 1]?.t ?? null } : null;
}

// Yahoo's weekly/monthly closes end with an extra point dated the latest day (after the period's
// own, which carries the same close, also for a period still running), so a long range's line ends
// on the last trading day; the same here.
export function withLastDay(points: { t: string; c: number }[], lastDay: string | null) {
  const last = points[points.length - 1];
  return lastDay && last && lastDay > last.t ? [...points, { t: lastDay, c: last.c }] : points;
}

/** The closes chart of a shaped series, in the shape the Yahoo loaders return. */
export function chartOf(range: ChartRange, s: Shaped): ChartData {
  const points = withLastDay(toPoints(s.bars), s.lastDay);
  return s.source === "screener" ? { range, points, source: "screener" } : { range, points, source: "yahoo", exchange: s.exchange };
}

/** A series' closes chart for a range from its stored bars, or null. */
export function storedChartFrom(key: string, range: ChartRange, got: Loaded): ChartData | null {
  const s = shapeStored(key, range, got);
  return s ? chartOf(range, s) : null;
}

// ---------------------------------------------------------------- reading many series at once

/**
 * How many days back a batched read for `range` reads bars (null: a range the store doesn't
 * serve). A single series is read whole (STORE_DAYS) and cut; many at once read only the range,
 * plus the days a series may lag the clock and still chart (MAX_QUOTE_AGE_DAYS) and two more.
 */
export function batchWindowDays(range: ChartRange): number | null {
  const r = storedRange(range);
  return r ? Math.min(STORE_DAYS, r.days + MAX_QUOTE_AGE_DAYS + 2) : null;
}

/**
 * True when bars read from `windowFrom` (ms) on hold every bar the range cuts from a series whose
 * last bar is `lastT`, so the cut is the same as from the whole series. A read of the store's own
 * span is the whole series.
 */
export function windowCovers(range: ChartRange, windowDays: number, windowFrom: number, lastT: string): boolean {
  if (windowDays >= STORE_DAYS) return true;
  const r = storedRange(range);
  // The cut keeps bars from the last close's day less the range's days (bars.ts sinceDays); the
  // window must start on or before that day. The query compares whole dates (day >= fromDay), so the
  // extra day is only a margin.
  return !!r && Date.parse(`${lastT}T00:00:00Z`) - r.days * DAY - DAY >= windowFrom;
}
