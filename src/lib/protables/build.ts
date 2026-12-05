// Pro tables, the server builder: an industry's company-table rows (./companies.ts) with the price
// figures, technical readings (the Signals engine on the last close) and shareholding added, kept in
// Next's shared data cache per industry per trading day. Prices are read under a time budget, as the
// basket heatmap reads them: a stock whose prices aren't read by then shows "Prices loading" and is
// listed in `pending`, the answer is not kept, and the view asks again (what was read meanwhile is
// held in the price store's caches, so each ask fills in more). A stock with no price series at all
// says so and is not pending, so the table can still be kept.
import { unstable_cache } from "next/cache";
import { getSector } from "@/lib/sector-content";
import { dataAsOf } from "@/lib/sector-content/insights";
import { ensureFinancials } from "@/lib/financials/load";
import { isoDay } from "@/lib/financials/rows";
import { latestDueTradingDay } from "@/lib/financials/trading-day";
import { ensureRiskStats } from "@/lib/baskets/projection-risk-data";
import { byDeadline } from "@/lib/baskets/run";
import { PERIODS, type Period } from "@/lib/baskets/periods";
import { seriesStats } from "@/lib/baskets/stats";
import { getMarketStocks } from "@/lib/landing/market-data";
import { PRICES_TAG, priceStorePaused, storedDailyChart } from "@/lib/prices/store";
import { loadBasket } from "@/lib/signals/data";
import { readingsNow, type Reading } from "@/lib/signals/readings";
import type { Metrics } from "@/lib/signals/compute";
import { isReit } from "@/components/stock/merge";
import type { ProValue } from "./catalogue";
import type { ProRow } from "./state";
import { proTableCompanies } from "./companies";
import { latestHoldings, type Holding } from "./holdings";

export type ProTableData = {
  slug: string;
  name: string;
  /** figures: the company-table snapshot; prices: the last bar day read; holdings: the latest quarter end used (all YYYY-MM-DD). */
  asOf: { figures: string; prices: string | null; holdings: string | null };
  rows: ProRow[];
  /** Stocks whose prices (or the day's returns, or shareholding) were still loading: ask again shortly. */
  pending: string[];
};

export type ProDeps = {
  loadBasket: typeof loadBasket;
  marketStocks: typeof getMarketStocks;
  holdings: typeof latestHoldings;
  chart1y: (t: string) => Promise<{ t: string; c: number }[] | null>;
  /** How long the prices are waited for (default PRICES_BUDGET_MS). */
  budgetMs?: number;
  /** The price store is skipping reads on this instance: a stock it found nothing for is still loading, not without history. */
  storePaused?: () => boolean;
};

// As the basket heatmap's backtest (run.ts PRICES_BUDGET_MS): past it, the rest count as still loading.
const PRICES_BUDGET_MS = 25_000;
// Stocks read at once (the store's own gate lets two database reads through at a time).
const CONCURRENCY = 8;
const REVALIDATE_SECONDS = 3_600;

const LOADING = "Prices loading";
const NO_PRICES = "No price history";
const TOO_NEW = "Not enough price history yet";
const PANEL_LOADING = "Industry comparison still loading";
const TRUST = "REITs and InvITs file unitholding, which the shareholding table doesn't carry";
const NO_HOLDINGS = "No shareholding stored";
const HOLDINGS_LOADING = "Shareholding loading";
const NOT_REPORTED = "Not reported";
const NO_PREVIOUS = "No earlier quarter stored";

// ---------------------------------------------------------------- which reading fills which column

/** The Signals readings asked for: the price levels the distance filters need, and the readings shown. */
const SIGNAL_IDS = [
  "close", "sma20", "sma50", "sma200", "ema21", "ema50", "supertrend", "macd", "macdSignal", "cloudTop", "cloudBottom", "dch20",
  "adx", "volRatio", "rsi14", "bbPctB", "atrPct", "rsInd63", "rsNifty63", "mansfield", "mom12_1", "stochK", "mfi14",
];
/** Close against a level: (close / level − 1) × 100. */
const DISTANCES: [string, string][] = [
  ["aboveSma20", "sma20"],
  ["aboveSma50", "sma50"],
  ["aboveSma200", "sma200"],
  ["aboveEma21", "ema21"],
  ["aboveEma50", "ema50"],
];
/** A reading shown as it is (the reading filters show the number their test reads). */
const AS_READ: [string, string][] = [
  ["rsi14", "rsi14"],
  ["adx14", "adx"],
  ["bbPctB", "bbPctB"],
  ["atrPct", "atrPct"],
  ["volRatio", "volRatio"],
  ["rsInd63", "rsInd63"],
  ["rsNifty63", "rsNifty63"],
  ["mansfield", "mansfield"],
  ["mom12_1", "mom12_1"],
  ["stochK", "stochK"],
  ["mfi14", "mfi14"],
  ["trending", "adx"],
  ["volSpike", "volRatio"],
  ["rsiAbove70", "rsi14"],
  ["rsiBelow30", "rsi14"],
];
/** Yes when the first reading is above the second. */
const ABOVE: [string, string, string][] = [
  ["supertrendUp", "close", "supertrend"],
  ["macdUp", "macd", "macdSignal"],
  ["break20", "close", "dch20"],
];
/** Every column the stock's own prices fill (near52High stays the company table's, ruling R1). */
const PRICE_IDS = [...DISTANCES.map(([id]) => id), "goldenCross", ...AS_READ.map(([id]) => id), ...ABOVE.map(([id]) => id), "aboveCloud", "maxFall1y"];
const RET_IDS: Partial<Record<Period, string>> = { "1D": "ret1d", "1W": "ret1w", "1M": "ret1m", "3M": "ret3m", "6M": "ret6m", "1Y": "ret1y" };
const OWN_IDS = ["promoters", "fii", "dii", "public", "shareholders", "dPromoters", "dFii", "dDii"] as const;
const CHANGE_OF: Partial<Record<(typeof OWN_IDS)[number], keyof Holding>> = { dPromoters: "promoters", dFii: "fii", dDii: "dii" };

const fin = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
// Four decimals: more than any column shows, without float noise (110 / 100 − 1 reads 10.000000000000009) or bulk in the cached JSON.
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Got = { v: number } | { why: string };

function readingOf(r: Reading | undefined): Got {
  if (r && fin(r.value)) return { v: r.value };
  if (r?.unavailable) return { why: sentence(r.unavailable) };
  if (r?.state === "When used") return { why: PANEL_LOADING };
  return { why: TOO_NEW };
}

/** The readings of `ids`, or the first one's reason when any is missing. */
function both(read: (id: string) => Got, ...ids: string[]): number[] | string {
  const got = ids.map(read);
  const miss = got.find((g) => !("v" in g));
  return miss ? (miss as { why: string }).why : got.map((g) => (g as { v: number }).v);
}

function fillPrices(values: Record<string, ProValue>, why: Record<string, string>, mx: Metrics) {
  const readings = new Map(readingsNow(mx, undefined, SIGNAL_IDS).map((r) => [r.id, r]));
  const read = (id: string) => readingOf(readings.get(id));
  const put = (id: string, v: ProValue | string, isWhy = typeof v === "string") => {
    if (isWhy) {
      values[id] = null;
      why[id] = v as string;
    } else {
      values[id] = typeof v === "number" ? r4(v) : v;
      delete why[id];
    }
  };
  const ratio = (id: string, a: string, b: string) => {
    const x = both(read, a, b);
    put(id, typeof x === "string" ? x : x[1] > 0 ? (x[0] / x[1] - 1) * 100 : TOO_NEW);
  };
  for (const [id, level] of DISTANCES) ratio(id, "close", level);
  ratio("goldenCross", "sma50", "sma200");
  for (const [id, sig] of AS_READ) {
    const g = read(sig);
    put(id, "v" in g ? g.v : g.why);
  }
  for (const [id, a, b] of ABOVE) {
    const x = both(read, a, b);
    put(id, typeof x === "string" ? x : x[0] > x[1], typeof x === "string");
  }
  const c = both(read, "close", "cloudTop", "cloudBottom");
  put("aboveCloud", typeof c === "string" ? c : c[0] > Math.max(c[1], c[2]), typeof c === "string");
}

function fillOwnership(values: Record<string, ProValue>, why: Record<string, string>, ticker: string, h: Holding | undefined) {
  for (const id of OWN_IDS) {
    const v = h?.[id] ?? null;
    if (fin(v)) {
      values[id] = id === "shareholders" ? v : r4(v);
      continue;
    }
    values[id] = null;
    const base = CHANGE_OF[id];
    why[id] = !h ? (isReit(ticker) ? TRUST : NO_HOLDINGS) : base && fin(h[base]) ? NO_PREVIOUS : NOT_REPORTED;
  }
}

// ---------------------------------------------------------------- reading the prices under a budget

type Loaded = { mx: Metrics | null; lastDay: string | null; fall: number | null; points: boolean };
const FAILED = "failed" as const;

async function loadOne(t: string, deps: ProDeps): Promise<Loaded> {
  const [basket, pts] = await Promise.all([deps.loadBasket([t], false), deps.chart1y(t)]);
  // No Nifty 50 in the store (it is down or pausing): a read to try again, not a stock without prices.
  if (!basket) throw new Error("no benchmark");
  const mx = basket.stocks.find((s) => s.ticker === t)?.mx ?? null;
  const days = mx?.ctx.bars.t;
  const st = pts && pts.length >= 2 ? seriesStats(pts) : null;
  return { mx, lastDay: days?.length ? days[days.length - 1] : null, fall: st ? st.maxDd : null, points: !!pts?.length };
}

/** Each ticker's prices, read a few at a time until the deadline; null for one still loading then (none is started after it). */
async function readAll(tickers: string[], deps: ProDeps): Promise<Map<string, Loaded | null>> {
  const deadline = Date.now() + (deps.budgetMs ?? PRICES_BUDGET_MS);
  const out = new Map<string, Loaded | null>();
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, tickers.length) }, async () => {
      while (next < tickers.length) {
        const t = tickers[next++];
        if (Date.now() >= deadline) {
          out.set(t, null);
          continue;
        }
        const got = await byDeadline(loadOne(t, deps).catch(() => FAILED), deadline);
        out.set(t, got === FAILED ? null : got);
      }
    }),
  );
  return out;
}

/**
 * Adds the returns 1D to 1Y (the landing's per-stock returns), the deepest fall over a year, the
 * technical filters and readings, and the shareholding to rows from proTableCompanies. Returns new
 * rows (the ones passed in are left as they are), the stocks still loading, and the as-of days.
 */
export async function fillMarket(rows: ProRow[], deps: ProDeps): Promise<{ rows: ProRow[]; pending: string[]; asOf: { prices: string | null; holdings: string | null } }> {
  const tickers = rows.map((r) => r.ticker);
  const [prices, market, holdings] = await Promise.all([
    readAll(tickers, deps),
    deps.marketStocks().catch(() => null),
    deps.holdings(tickers).catch(() => null),
  ]);
  const paused = deps.storePaused?.() ?? false;
  const pending: string[] = [];
  let pricesAsOf: string | null = null;
  let holdingsAsOf: string | null = null;

  const out = rows.map((r): ProRow => {
    const values = { ...r.values };
    const why = { ...r.why };
    let waiting = false;
    const blank = (ids: Iterable<string>, reason: string) => {
      for (const id of ids) {
        values[id] = null;
        why[id] = reason;
      }
    };

    // Returns 1D to 1Y
    const rets = market?.stocks[r.ticker]?.r;
    PERIODS.forEach((p, i) => {
      const id = RET_IDS[p];
      if (!id) return;
      const v = rets?.[i];
      if (fin(v)) values[id] = r4(v);
      else blank([id], !market ? LOADING : rets ? TOO_NEW : NO_PRICES);
    });
    if (!market) waiting = true;

    // Prices: the technical filters and readings, and the deepest fall
    const got = prices.get(r.ticker) ?? null;
    if (!got || (!got.mx && paused)) {
      blank(PRICE_IDS, LOADING);
      waiting = true;
    } else {
      if (got.mx) fillPrices(values, why, got.mx);
      else blank(PRICE_IDS, got.points ? TOO_NEW : NO_PRICES);
      if (fin(got.fall)) {
        values.maxFall1y = r4(got.fall);
        delete why.maxFall1y;
      } else blank(["maxFall1y"], got.points ? TOO_NEW : NO_PRICES);
      if (got.mx && got.lastDay && (!pricesAsOf || got.lastDay > pricesAsOf)) pricesAsOf = got.lastDay;
    }

    // Ownership
    if (!holdings) {
      blank(OWN_IDS, HOLDINGS_LOADING);
      waiting = true;
    } else {
      const h = holdings.get(r.ticker);
      fillOwnership(values, why, r.ticker, h);
      if (h && (!holdingsAsOf || h.quarter > holdingsAsOf)) holdingsAsOf = h.quarter;
    }

    if (waiting) pending.push(r.ticker);
    return { ...r, values, why };
  });
  return { rows: out, pending, asOf: { prices: pricesAsOf, holdings: holdingsAsOf } };
}

// ---------------------------------------------------------------- the cached table

/** The real sources (exported for scripts that time the build). */
export const PRO_DEPS: ProDeps = {
  loadBasket,
  marketStocks: getMarketStocks,
  holdings: latestHoldings,
  chart1y: (t) => storedDailyChart(t, "1Y"),
  storePaused: priceStorePaused,
};

async function assemble(slug: string): Promise<ProTableData | null> {
  await ensureFinancials();
  await ensureRiskStats();
  const sector = getSector(slug);
  const base = proTableCompanies(slug);
  if (!sector || !base) return null;
  const { rows, pending, asOf } = await fillMarket(base, PRO_DEPS);
  const figures = dataAsOf();
  return { slug, name: sector.name, asOf: { figures: isoDay(figures) ?? figures, ...asOf }, rows, pending };
}

// Outside a Next server (a script) unstable_cache has no cache and throws: build without it.
const noNextCache = (e: unknown) => e instanceof Error && e.message.includes("incrementalCache missing");

/**
 * An industry's (or index's) Pro table, null for an unknown or muted one. Kept in the shared data cache
 * per trading day (the daily price top-up expires PRICES_TAG) only when nothing is pending: a partial
 * answer goes out as it is and the next ask builds again.
 */
export async function buildProTable(slug: string): Promise<ProTableData | null> {
  const day = latestDueTradingDay(new Date()).toISOString().slice(0, 10);
  const partial: { data: ProTableData | null } = { data: null };
  const kept = unstable_cache(
    async () => {
      const data = await assemble(slug);
      if (data?.pending.length) {
        partial.data = data;
        // Thrown so it is not kept; buildProTable answers with it below.
        throw new Error(`pro tables: ${slug} has ${data.pending.length} stocks still loading`);
      }
      return data;
    },
    ["pro-table-v1", slug, day],
    { revalidate: REVALIDATE_SECONDS, tags: [PRICES_TAG] },
  );
  try {
    return await kept();
  } catch (e) {
    if (partial.data) return partial.data;
    if (noNextCache(e)) return assemble(slug);
    throw e;
  }
}
