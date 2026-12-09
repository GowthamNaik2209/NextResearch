// Every price-based figure a stock shows outside its live price tag (returns 1D to 5Y, YTD, the
// 52-week range and the close it is measured from), worked out from the price store's daily bars to
// one day: the Nifty 50's last stored close. ./figures-refresh.ts writes them to the PriceFigure
// table after the evening top-up; the company table (financials/query.ts) lays them over Screener's
// fundamentals, so the Pro tables, the pop-up, the landing movers and the trend percentile all read
// the same numbers on the same date. Pure (no I/O), so it is unit-tested.
//
// How each figure is measured, for every stock and the Nifty alike. Each period runs over the same
// days as the site's charts and the Baskets page's periods (src/lib/baskets/periods.ts, the store's
// ranges in ./bars.ts), so a stock's "1Y" here is its 1Y chart line's change and the Nifty's is the
// landing page's and the heatmap's:
// - the end is the stock's last close on or before the day (a stock that last traded more than
//   MAX_QUOTE_AGE_DAYS before it has no figures at all: its series has stopped);
// - each period starts on one of the Nifty's trading days (periodStarts): 1M, 6M and 1Y on the first
//   one inside the chart range (31, 183 and 366 days back); 3Y and 5Y, drawn on weekly bars, on the
//   last one of the week the range (1100 and 1830 days back) starts in; 1W and 3M on the
//   last one on or before 7 and 91 days back; YTD on the year's last before this year; 1D the one
//   before the day. A stock's return starts at its last close on or before that day, and is blank
//   when that close is more than MAX_GAP_DAYS older (a stock listed since then has no figure for the
//   period, rather than its return since listing);
// - 3Y and 5Y are yearly rates (CAGR) over 3 and 5 years;
// - the 52-week range is the lowest low and highest high inside the 1Y range (closes for a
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

// Each period's span back from the day, as the chart ranges (./bars.ts RANGES) and the Baskets page's
// cuts (periods.ts PERIOD_SRC) measure it: "first" = the first trading day inside the span,
// "onOrBefore" = the last trading day on or before its start.
const SPANS: Record<Exclude<FigurePeriod, "1D" | "YTD">, { days: number; pick: "first" | "onOrBefore" }> = {
  "1W": { days: 7, pick: "onOrBefore" },
  "1M": { days: 31, pick: "first" },
  "3M": { days: 91, pick: "onOrBefore" },
  "6M": { days: 183, pick: "first" },
  "1Y": { days: 366, pick: "first" },
  "3Y": { days: 1100, pick: "first" },
  "5Y": { days: 1830, pick: "first" },
};
/** The 52-week range covers the 1Y range's days. */
export const YEAR_DAYS = SPANS["1Y"].days;

/** The Sunday ending `day`'s Monday-to-Sunday week (YYYY-MM-DD), as the weekly bars group days. */
function weekEnd(day: string): string {
  const t = Date.parse(`${day}T00:00:00Z`);
  const dow = new Date(t).getUTCDay(); // 0 = Sunday
  return iso(t + ((7 - dow) % 7) * DAY);
}

/** The day `days` before `asOf` (YYYY-MM-DD). */
export const daysBack = (asOf: string, days: number) => iso(Date.parse(`${asOf}T00:00:00Z`) - days * DAY);

/**
 * The trading day each period ending on `asOf` starts on, from the Nifty 50's trading days (oldest
 * first, up to `asOf`): null where its closes don't reach that far.
 */
export function periodStarts(asOf: string, niftyDays: string[]): Record<FigurePeriod, string | null> {
  const days = niftyDays.filter((t) => t <= asOf);
  const onOrBefore = (day: string) => {
    const i = lastOnOrBefore(days.map((t) => ({ t })), day);
    return i >= 0 ? days[i] : null;
  };
  const first = (day: string) => days.find((t) => t >= day) ?? null;
  const out = {
    "1D": days.length >= 2 && days[days.length - 1] === asOf ? days[days.length - 2] : onOrBefore(daysBack(asOf, 1)),
    YTD: onOrBefore(`${Number(asOf.slice(0, 4)) - 1}-12-31`),
  } as Record<FigurePeriod, string | null>;
  for (const [p, { days: n, pick }] of Object.entries(SPANS) as [keyof typeof SPANS, (typeof SPANS)[keyof typeof SPANS]][]) {
    const from = daysBack(asOf, n);
    // A "first" start needs closes from before the span (else the series only starts inside it).
    out[p] = pick === "first" ? (days.length && days[0] < from ? first(from) : null) : onOrBefore(from);
  }
  // The 3Y and 5Y charts (and the Baskets page's 3Y) are drawn on weekly bars: their first close is the
  // last trading day of the week the range starts in (bars.ts rollUp), so these periods start there.
  for (const p of ["3Y", "5Y"] as const) {
    const d = out[p];
    if (d) out[p] = onOrBefore(weekEnd(d));
  }
  return out;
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
    // A yearly rate over 3 or 5 years (as Screener states it; the ranges run a few days longer), so the
    // total return is ((1 + rate)^years - 1) again (the landing movers' 3Y, baskets/movers.ts totalFromCagr).
    const years = p === "3Y" ? 3 : p === "5Y" ? 5 : 1;
    ret[p] = (Math.pow(growth, 1 / years) - 1) * 100;
  }
  // The 52 weeks: the 1Y range's days, to the day.
  const yearFrom = daysBack(asOf, YEAR_DAYS);
  let low: number | null = null;
  let high: number | null = null;
  for (let i = endAt; i >= 0 && bars[i].t >= yearFrom; i--) {
    const b = bars[i];
    const lo = b.l != null && b.l > 0 ? b.l : b.c;
    const hi = b.h != null && b.h > 0 ? b.h : b.c;
    if (lo > 0 && (low == null || lo < low)) low = lo;
    if (hi > 0 && (high == null || hi > high)) high = hi;
  }
  return { close: end.c, closeDay: end.t, ret, low52: low, high52: high };
}
