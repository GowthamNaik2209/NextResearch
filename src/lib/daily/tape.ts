// The tape: 52-week highs and lows, volume spikes, gainers and fallers among covered companies.
// Pure: the builder feeds it daily bars from the price store (and, optionally, the day's bulk/block
// deals and a ticker -> home industry lookup).
import type { TapePart } from "./types";
import { isRoundTrip } from "./clean";
import { listCompanyMetrics } from "@/lib/sector-content/insights";

export type Bar = { day: string; close: number; high: number | null; low: number | null; volume: number | null };
type Deal = { symbol: string; clientName: string; side: "BUY" | "SELL"; day: string };

const HIGH_WINDOW = 250;
const HIGH_MIN_BARS = 200;
const VOL_WINDOW = 20;
const VOL_MIN_BARS = 15;
const SPIKE_MULTIPLE = 3;
const TOP_MOVERS = 5;

/** Close above the highest high of the previous 250 sessions (`prior` is those sessions); needs 200 or more. */
export function isNewHigh(close: number, prior: Bar[]): boolean {
  if (prior.length < HIGH_MIN_BARS) return false;
  return close > Math.max(...prior.slice(-HIGH_WINDOW).map((b) => b.high ?? b.close));
}

/** Close below the lowest low of the previous 250 sessions; needs 200 or more. */
export function isNewLow(close: number, prior: Bar[]): boolean {
  if (prior.length < HIGH_MIN_BARS) return false;
  return close < Math.min(...prior.slice(-HIGH_WINDOW).map((b) => b.low ?? b.close));
}

/** Today's volume over the average of the previous 20 sessions' volumes; null with fewer than 15 usable ones. */
export function volumeMultiple(today: number, prior: (number | null)[]): number | null {
  const vols = prior.slice(-VOL_WINDOW).filter((v): v is number => v != null && v > 0);
  if (vols.length < VOL_MIN_BARS) return null;
  const avg = vols.reduce((a, b) => a + b, 0) / vols.length;
  return avg > 0 ? today / avg : null;
}

/** Each covered ticker's home industry: its highest-centrality industry. */
function defaultHomeOf(): (ticker: string) => string | null {
  const best = new Map<string, { slug: string; centrality: number }>();
  for (const c of listCompanyMetrics()) {
    const prev = best.get(c.ticker);
    if (!prev || c.centrality > prev.centrality) best.set(c.ticker, { slug: c.sectorSlug, centrality: c.centrality });
  }
  return (t) => best.get(t)?.slug ?? null;
}

function group(tickers: string[], homeOf: (t: string) => string | null): TapePart["highs"] {
  const by = new Map<string, string[]>();
  for (const t of tickers) {
    const slug = homeOf(t);
    if (slug) by.set(slug, [...(by.get(slug) ?? []), t]);
  }
  return [...by.entries()]
    .map(([sectorSlug, ts]) => ({ sectorSlug, count: ts.length, tickers: ts.sort() }))
    .sort((a, b) => b.count - a.count || a.sectorSlug.localeCompare(b.sectorSlug));
}

/**
 * The tape for `day`. `bars` holds each ticker's daily bars, oldest first; a ticker without a bar on
 * `day` is left out. "Prior" bars are those strictly before `day`.
 */
export function tape(bars: Map<string, Bar[]>, day: string, deals: Deal[] = [], homeOf: (ticker: string) => string | null = defaultHomeOf()): TapePart {
  const highs: string[] = [];
  const lows: string[] = [];
  const spikes: TapePart["spikes"] = [];
  const moves: { ticker: string; pct: number }[] = [];
  for (const [ticker, all] of bars) {
    const today = all.find((b) => b.day === day);
    if (!today) continue;
    const prior = all.filter((b) => b.day < day);
    if (isNewHigh(today.close, prior)) highs.push(ticker);
    if (isNewLow(today.close, prior)) lows.push(ticker);
    if (today.volume != null) {
      const m = volumeMultiple(today.volume, prior.map((b) => b.volume).slice(-VOL_WINDOW));
      if (m != null && m >= SPIKE_MULTIPLE) {
        const roundTrip = deals.some((d) => d.symbol === ticker && d.day === day && isRoundTrip(deals, d));
        spikes.push({ ticker, multiple: m, roundTrip });
      }
    }
    const prev = prior[prior.length - 1];
    if (prev && prev.close > 0) moves.push({ ticker, pct: (today.close / prev.close - 1) * 100 });
  }
  const sorted = [...moves].sort((a, b) => b.pct - a.pct);
  return {
    highs: group(highs, homeOf),
    lows: group(lows, homeOf),
    spikes: spikes.sort((a, b) => b.multiple - a.multiple),
    gainers: sorted.slice(0, TOP_MOVERS),
    fallers: sorted.slice(-TOP_MOVERS).reverse(),
  };
}
