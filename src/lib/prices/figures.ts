// Every price-based figure a stock shows outside its live price tag (returns 1D to 5Y, YTD, the
// 52-week range and the close it is measured from), worked out from the price store's daily bars to
// one day: the Nifty 50's last stored close. ./figures-refresh.ts writes them to the PriceFigure
// table after the evening top-up; the company table (financials/query.ts) lays them over Screener's
// fundamentals, so the Pro tables, the pop-up, the landing movers and the trend percentile all read
// the same numbers on the same date. Pure (no I/O), so it is unit-tested.
//
// How each figure is measured, for every stock and the Nifty alike:
// - the end is the stock's last close on or before the day (a stock that last traded more than
//   MAX_QUOTE_AGE_DAYS before it has no figures at all: its series has stopped);
// - each return starts at the last close on or before the same date a period earlier (a calendar
//   week, month(s) or year(s); YTD: the last day of the year before; 1D: the Nifty's close before
//   the day), and is blank when that close is more than MAX_GAP_DAYS older than the start date (a
//   stock listed since then has no figure for the period, rather than its return since listing);
// - 3Y and 5Y are yearly rates (CAGR) over exactly 3 and 5 years;
// - the 52-week range is the lowest low and highest high of the year to the day (closes for a
//   closes-only series).
// Before any of it, demergers are scaled out and a history cut where it starts again (as charts are).
import { MAX_QUOTE_AGE_DAYS } from "@/lib/live/freshness";
import { HISTORY_FROM } from "@/lib/live/yahoo";
import { adjustDemergers } from "@/lib/live/demergers";
import type { StoredBar } from "./bars";

const DAY = 86_400_000;
/** How much older than a period's start date its first close may be (a weekend plus exchange holidays). */
export const MAX_GAP_DAYS = 7;

export const FIGURE_PERIODS = ["1D", "1W", "1M", "3M", "6M", "YTD", "1Y", "3Y", "5Y"] as const;
export type FigurePeriod = (typeof FIGURE_PERIODS)[number];

export type PriceFigures = {
  /** The last close the figures run to, and its day (on or before `asOf`). */
  close: number;
  closeDay: string;
  /** % change over each period; 3Y and 5Y as yearly rates. Null where the history doesn't cover it. */
  ret: Record<FigurePeriod, number | null>;
  /** 52-week low and high (over the history there is, for a stock listed within the year). */
  low52: number | null;
  high52: number | null;
};

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** `day` (YYYY-MM-DD) moved back `months` calendar months, kept within the month (31 Mar less 1 = 28/29 Feb). */
export function monthsBack(day: string, months: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const total = y * 12 + (m - 1) - months;
  const ty = Math.floor(total / 12);
  const tm = total - ty * 12;
  const last = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${ty}-${String(tm + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

/** The start date of each period ending on `asOf`; 1D comes from the Nifty's closes (the trading day before). */
export function periodStarts(asOf: string, niftyDays: string[]): Record<FigurePeriod, string | null> {
  let prev: string | null = null;
  for (const t of niftyDays) {
    if (t >= asOf) break;
    prev = t;
  }
  return {
    "1D": prev,
    "1W": iso(Date.parse(`${asOf}T00:00:00Z`) - 7 * DAY),
    "1M": monthsBack(asOf, 1),
    "3M": monthsBack(asOf, 3),
    "6M": monthsBack(asOf, 6),
    YTD: `${Number(asOf.slice(0, 4)) - 1}-12-31`,
    "1Y": monthsBack(asOf, 12),
    "3Y": monthsBack(asOf, 36),
    "5Y": monthsBack(asOf, 60),
  };
}

/** Index of the last bar on or before `day` (bars oldest first), or -1. */
function lastOnOrBefore(bars: { t: string }[], day: string): number {
  let lo = 0, hi = bars.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (bars[m].t <= day) lo = m + 1;
    else hi = m;
  }
  return lo - 1;
}

/** A series' daily bars as the charts read them: cut where its history starts again, demergers scaled (not for a closes-only Screener series, already adjusted). */
export function chartBars(key: string, source: string, bars: StoredBar[]): StoredBar[] {
  const from = HISTORY_FROM[key];
  const kept = from ? bars.filter((b) => b.t >= from) : bars;
  return source === "screener" ? kept : adjustDemergers(key, kept, "1d");
}

/**
 * One series' figures to `asOf` from its daily bars (oldest first, as chartBars gives them), or
 * null when it has no close within MAX_QUOTE_AGE_DAYS of the day. `starts`: periodStarts(asOf, …).
 */
export function priceFigures(bars: StoredBar[], asOf: string, starts: Record<FigurePeriod, string | null>): PriceFigures | null {
  const endAt = lastOnOrBefore(bars, asOf);
  if (endAt < 0) return null;
  const end = bars[endAt];
  if (!(end.c > 0) || Date.parse(`${asOf}T00:00:00Z`) - Date.parse(`${end.t}T00:00:00Z`) > MAX_QUOTE_AGE_DAYS * DAY) return null;
  const ret = {} as Record<FigurePeriod, number | null>;
  for (const p of FIGURE_PERIODS) {
    const start = starts[p];
    const at = start ? lastOnOrBefore(bars, start) : -1;
    const base = at >= 0 && at < endAt ? bars[at] : null;
    const covered = !!base && base.c > 0 && Date.parse(`${start}T00:00:00Z`) - Date.parse(`${base.t}T00:00:00Z`) <= MAX_GAP_DAYS * DAY;
    if (!covered) {
      ret[p] = null;
      continue;
    }
    const growth = end.c / base!.c;
    const years = p === "3Y" ? 3 : p === "5Y" ? 5 : 1;
    ret[p] = (Math.pow(growth, 1 / years) - 1) * 100;
  }
  // The 52 weeks: after the same date a year before, to the day.
  const yearAgo = monthsBack(asOf, 12);
  let low: number | null = null;
  let high: number | null = null;
  for (let i = endAt; i >= 0 && bars[i].t > yearAgo; i--) {
    const b = bars[i];
    const lo = b.l != null && b.l > 0 ? b.l : b.c;
    const hi = b.h != null && b.h > 0 ? b.h : b.c;
    if (lo > 0 && (low == null || lo < low)) low = lo;
    if (hi > 0 && (high == null || hi > high)) high = hi;
  }
  return { close: end.c, closeDay: end.t, ret, low52: low, high52: high };
}
