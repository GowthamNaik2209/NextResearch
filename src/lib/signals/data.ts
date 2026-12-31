// Server side of the signal backtests (docs/SIGNALS.md section 1): a stock's daily bars and the
// Nifty 50 from the price store, and the covered-stock panel (each day's Trend percentile, and each
// industry's median 3-month return) that the Relative indicators read. The panel reads every covered
// stock's closes, so it is built once per server instance and kept for six hours.
//
// Every read is the price store's alone. One that couldn't be read just now (StoreUnreadable) throws
// through loadStock and loadBasket (the request fails and is asked again) and fails a panel build, so
// a panel short of the stocks it couldn't read is never kept for six hours.
import { storedDailyBars, storedDailyChart } from "@/lib/prices/store";
import { listBasketUniverse } from "@/lib/baskets/industry";
import { listFinancials } from "@/lib/financials/store";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { alignTo, dataGaps, Metrics, type DailyBars, type PanelRows } from "./compute";
import { trendByDay, yearReturns } from "./panel";
import { PENDING, waitUpTo } from "./wait";
import { median } from "@/lib/math";

const PANEL_TTL_MS = 6 * 60 * 60 * 1000;
const EMPTY_READ_MS = 61_000;
const IND_DAYS = 63;
// An industry's median needs this many covered stocks with a 3-month return that day.
const MIN_INDUSTRY = 5;
const READS_AT_ONCE = 8;

type Panel = { days: string[]; byTicker: Map<string, PanelRows> };

/**
 * The stocks the Trend percentile ranks among: every company in the company table, as its withTrend
 * ranks f.cagr[0] (financials/trend.ts), so the panel's last day matches f.trend. Before the table is
 * installed (a script), the covered basket stocks.
 */
function rankedTickers(): string[] {
  try {
    const rows = listFinancials().map((f) => f.ticker);
    if (rows.length) return rows;
  } catch {
    // Not installed.
  }
  return listBasketUniverse().map((s) => s.ticker);
}

async function buildPanel(): Promise<Panel | null> {
  const universe = listBasketUniverse();
  const ranked = rankedTickers();
  const nifty = await storedDailyChart(BENCHMARKS.nifty50.symbol, "5Y");
  if (!nifty?.length) return null;
  const days = nifty.map((p) => p.t);
  // Each stock's closes as stored, for its past-year returns (./panel.ts), and put on the Nifty's days
  // for the industry medians.
  const tickers = [...new Set([...ranked, ...universe.map((s) => s.ticker)])];
  const stored = new Map<string, { t: string; c: number }[]>();
  for (let i = 0; i < tickers.length; i += READS_AT_ONCE) {
    const batch = tickers.slice(i, i + READS_AT_ONCE);
    // A read that throws (the store couldn't be read just now) fails the build: kept nowhere, built again on the next ask.
    const got = await Promise.all(batch.map((t) => storedDailyChart(t, "5Y")));
    batch.forEach((t, j) => {
      const pts = got[j];
      if (pts?.length) stored.set(t, pts);
    });
  }
  const closes = new Map<string, (number | null)[]>();
  for (const s of universe) {
    const pts = stored.get(s.ticker);
    // Carried over a missing day, but not back before the stock's first close.
    if (pts) closes.set(s.ticker, alignTo(days, pts).map((c, k) => (days[k] < pts[0].t ? null : c)));
  }
  if (closes.size < universe.length / 2) return null;
  const rankedSet = new Set(ranked);
  const trend = trendByDay(days, new Map([...stored].filter(([t]) => rankedSet.has(t)).map(([t, pts]) => [t, yearReturns(days, pts)])));
  const industry = new Map(universe.map((s) => [s.ticker, s.industries[0]?.slug ?? null]));
  const byTicker = new Map<string, PanelRows>([...closes.keys()].map((t) => [t, { trend: trend.get(t) ?? new Map(), ind63: new Map() }]));
  const ret = (c: (number | null)[], i: number, n: number) => (i >= n && c[i] != null && c[i - n] != null && (c[i - n] as number) > 0 ? ((c[i] as number) / (c[i - n] as number) - 1) * 100 : null);
  for (let i = 0; i < days.length; i++) {
    const quarterly = new Map<string, number[]>();
    for (const [t, c] of closes) {
      const q = ret(c, i, IND_DAYS);
      const ind = industry.get(t);
      if (q != null && ind) quarterly.set(ind, [...(quarterly.get(ind) ?? []), q]);
    }
    const medians = new Map<string, number>();
    for (const [ind, qs] of quarterly) {
      if (qs.length < MIN_INDUSTRY) continue;
      medians.set(ind, median(qs)!);
    }
    for (const [t] of closes) {
      const ind = industry.get(t);
      const med = ind ? medians.get(ind) : undefined;
      if (med != null) byTicker.get(t)!.ind63.set(days[i], med);
    }
  }
  return { days, byTicker };
}

// One build at a time per instance, however long it takes (a cold price cache means ~450 reads);
// the last one built serves for six hours, and readings use it when no rule asks for it.
let built: { at: number; panel: Panel } | null = null;
let building: Promise<Panel | null> | null = null;
const peekPanel = () => (built && Date.now() - built.at < PANEL_TTL_MS ? built.panel : null);
function panel(): Promise<Panel | null> {
  const ready = peekPanel();
  if (ready) return Promise.resolve(ready);
  building ??= buildPanel()
    .then((p) => {
      if (p) built = { at: Date.now(), panel: p };
      return p;
    })
    .catch((e) => (console.error("signals: panel build failed", e), null))
    .finally(() => (building = null));
  return building;
}
// How long a page request waits for a panel still building before answering "try again shortly".
// The nightly alert check (./alerts.ts) can't ask again, so it passes its own, longer wait.
export const PANEL_WAIT_MS = 25_000;

export type StockData = { mx: Metrics; source: string; lastDay: string };

/** The panel isn't built yet: it carries on in the background, and the request should be made again shortly. */
export class PanelPending extends Error {
  constructor() {
    super("signals: covered-stock panel still building");
  }
}

/**
 * A covered stock's metrics, or null when the store has no prices for it; throws StoreUnreadable
 * (prices/store.ts) when the store couldn't be read just now. `needPanel`: the rules read
 * the Trend percentile or RS vs industry, so the panel is built if this instance hasn't one, waiting
 * up to `panelWaitMs` for it before throwing PanelPending.
 */
export async function loadStock(ticker: string, needPanel: boolean, panelWaitMs = PANEL_WAIT_MS): Promise<StockData | null> {
  const [stock, nifty, p] = await Promise.all([storedDailyBars(ticker, "5Y"), storedDailyChart(BENCHMARKS.nifty50.symbol, "5Y"), needPanel ? waitUpTo(panel(), panelWaitMs) : Promise.resolve(peekPanel())]);
  if (p === PENDING) throw new PanelPending();
  if (!stock || stock.bars.length < 30) return null;
  // A stock with prices that this panel hasn't (its closes couldn't be read as it was built): the panel
  // is built again on the next ask, once the empty read is no longer held (a minute, live/cache.ts).
  if (p && built?.panel === p && !p.byTicker.has(ticker) && Date.now() - built.at > EMPTY_READ_MS) built = null;
  const b = stock.bars;
  const bars: DailyBars = { t: b.map((x) => x.t), o: b.map((x) => x.o), h: b.map((x) => x.h), l: b.map((x) => x.l), c: b.map((x) => x.c), v: b.map((x) => x.v) };
  const mx = new Metrics({ bars, nifty: alignTo(bars.t, nifty ?? []), panel: p?.byTicker.get(ticker) ?? null, panelAsked: needPanel, gaps: dataGaps(bars) });
  return { mx, source: stock.source, lastDay: bars.t[bars.t.length - 1] };
}

// Stocks read at once when loading a basket.
const BASKET_READS = 8;

export type BasketData = { stocks: { ticker: string; mx: Metrics }[]; missing: string[]; nifty: { t: string; c: number }[] };

/** Every stock of a basket (those with prices), and the Nifty 50's closes for the basket's calendar. */
export async function loadBasket(tickers: string[], needPanel: boolean, panelWaitMs = PANEL_WAIT_MS): Promise<BasketData | null> {
  const nifty = await storedDailyChart(BENCHMARKS.nifty50.symbol, "5Y");
  if (!nifty?.length) return null;
  const stocks: { ticker: string; mx: Metrics }[] = [];
  const missing: string[] = [];
  for (let i = 0; i < tickers.length; i += BASKET_READS) {
    const batch = tickers.slice(i, i + BASKET_READS);
    const got = await Promise.all(batch.map((t) => loadStock(t, needPanel, panelWaitMs)));
    batch.forEach((t, j) => (got[j] ? stocks.push({ ticker: t, mx: got[j]!.mx }) : missing.push(t)));
  }
  return { stocks, missing, nifty };
}
