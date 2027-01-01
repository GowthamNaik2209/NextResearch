// Pro tables, the server builder: an industry's company-table rows (./companies.ts, which carry the
// price figures: returns 1D to 5Y and YTD, the 52-week range, all to one last close) with the
// technical readings (the Signals engine on the price store's daily bars), the largest falls and
// shareholding added, kept in Next's shared data cache per industry per trading day. The stored bars
// are read under a time budget, as the basket heatmap reads them: a stock whose bars aren't read by
// then shows "Prices loading" and is listed in `pending`, the answer is not kept, and the view asks
// again. One pass over the list per industry per instance keeps reading after the response, so each
// ask fills in more. A stock with no price series at all says so and is not pending. The table is
// kept only when complete: nothing pending, the price statistics installed, the covered-stock
// comparison (RS vs industry) built, and the shareholding read (down for a while some evenings);
// until then it is `partial` and the view asks again. Nothing here reads a live quote: the bars are
// the store's closes only.
import { unstable_cache } from "next/cache";
import { getSector } from "@/lib/sector-content";
import { dataAsOf } from "@/lib/sector-content/insights";
import { ensureFinancials } from "@/lib/financials/load";
import { isoDay } from "@/lib/financials/rows";
import { ensureRiskStats, riskStatsLoading } from "@/lib/baskets/projection-risk-data";
import { byDeadline } from "@/lib/baskets/run";
import { seriesStats } from "@/lib/baskets/stats";
import { sinceDays } from "@/lib/prices/bars";
import { figuresDay, lastTradingDay } from "@/lib/baskets/ideas-data";
import { peekCached } from "@/lib/live/cache";
import { loadBasket, PanelPending, type BasketData } from "@/lib/signals/data";
import { readingsNow, type Reading } from "@/lib/signals/readings";
import type { Metrics } from "@/lib/signals/compute";
import { isReit } from "@/components/stock/merge";
import type { ProValue } from "./catalogue";
import type { ProRow, ProTableData } from "./state";
import { proTableCompanies } from "./companies";
import { latestHoldings, type Holding } from "./holdings";

// The answer's shape lives in ./state.ts (client-safe), so the view never imports this server file.
export type { ProTableData } from "./state";

export type ProDeps = {
  loadBasket: typeof loadBasket;
  holdings: typeof latestHoldings;
  /**
   * Asked as a stock's read comes back with no bars: whether the store answered "no series" ("none"),
   * had a series too short for the readings ("short"), or never answered (the read failed, timed
   * out or was skipped by the store's pause: "unread", so the stock is still loading).
   */
  storedSeries: (t: string) => StoredSeries;
  /** How long the prices are waited for (default PRICES_BUDGET_MS). */
  budgetMs?: number;
};

export type StoredSeries = "none" | "short" | "unread";

// Per ask: rows with the company-table figures go out quickly. The list's pass keeps reading after
// the deadline, so each later ask fills in more.
const PRICES_BUDGET_MS = 8_000;
// Stocks read at once (the store's own gate lets two database reads through at a time).
const CONCURRENCY = 8;

const LOADING = "Prices loading";
const NO_PRICES = "No price history";
const TOO_NEW = "Not enough price history yet";
const UNDER_3Y = "Under 3 years of prices";
const PANEL_LOADING = "Industry comparison still loading";
const TRUST = "REITs and InvITs file unitholding, which the shareholding table doesn't carry";
const NO_HOLDINGS = "No shareholding stored";
const HOLDINGS_DOWN = "Shareholding not available right now";
const NOT_REPORTED = "Not reported";
const NO_PREVIOUS = "No earlier quarter stored";
const NO_YEAR_BACK = "No quarter a year back stored";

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
/**
 * Every column the stock's own stored bars fill. The returns (1D to 5Y, YTD) and the 52-week columns
 * (near52High among them) are the company table's price figures (./companies.ts), not worked out
 * again here, so they match the stock pop-up's.
 */
const PRICE_IDS = [...DISTANCES.map(([id]) => id), "goldenCross", ...AS_READ.map(([id]) => id), ...ABOVE.map(([id]) => id), "aboveCloud", "maxFall1y", "maxFall3y"];
// "Largest fall 1Y": the last year of the closes already loaded (the store's 1Y range, prices/shape.ts).
const YEAR_DAYS = 366;
// "Largest fall 3Y": the 5 years of closes loaded; a stock with under 3 years of them has none.
const THREE_YEAR_DAYS = 3 * 365 + 1;
// The loaded closes must start within this many days of the window's start to count as covering it.
const COVER_SLACK_DAYS = 31;
const OWN_IDS = ["promoters", "fii", "dii", "public", "shareholders", "dPromoters", "dFii", "dDii", "dPromoters1y", "dFii1y", "dShareholders1y"] as const;
const CHANGE_OF: Partial<Record<(typeof OWN_IDS)[number], keyof Holding>> = {
  dPromoters: "promoters",
  dFii: "fii",
  dDii: "dii",
  dPromoters1y: "promoters",
  dFii1y: "fii",
  dShareholders1y: "shareholders",
};
const YEAR_CHANGES = new Set<string>(["dPromoters1y", "dFii1y", "dShareholders1y"]);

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
    why[id] = !h ? (isReit(ticker) ? TRUST : NO_HOLDINGS) : base && fin(h[base]) ? (YEAR_CHANGES.has(id) ? NO_YEAR_BACK : NO_PREVIOUS) : NOT_REPORTED;
  }
}

// ---------------------------------------------------------------- reading the prices under a budget

type Loaded = { mx: Metrics | null; lastDay: string | null; fall: number | null; fall3: number | null; series: StoredSeries | null };
type Run = { panelPending: boolean };

function closesOf(mx: Metrics): { t: string; c: number }[] {
  const { t, c } = mx.ctx.bars;
  const pts: { t: string; c: number }[] = [];
  t.forEach((day, i) => {
    const v = c[i];
    if (fin(v) && v > 0) pts.push({ t: day, c: v });
  });
  return pts;
}
const dayMs = (d: string) => Date.parse(`${d}T00:00:00Z`);

/**
 * The deepest fall over the last `days` of a stock's loaded closes, % (0 or negative), or null under
 * two closes. With `whole`, the closes must cover the whole window (a younger listing has none).
 */
export function fallOver(mx: Metrics, days: number, whole = false): number | null {
  const pts = closesOf(mx);
  if (!pts.length) return null;
  const end = dayMs(pts[pts.length - 1].t);
  if (whole && dayMs(pts[0].t) > end - (days - COVER_SLACK_DAYS) * 86_400_000) return null;
  const win = sinceDays(pts, days, end);
  return win.length >= 2 ? (seriesStats(win)?.maxDd ?? null) : null;
}

/** The deepest fall over the last year of a stock's loaded closes (see fallOver). */
export function yearFall(mx: Metrics): number | null {
  return fallOver(mx, YEAR_DAYS);
}

/**
 * A stock's bars, with the covered-stock panel when it is built (RS vs industry). The panel isn't
 * waited for: asking starts its build (one at a time per instance), and until it is in, the stocks
 * are read without it; later asks fill RS vs industry.
 */
async function basketOf(t: string, deps: ProDeps, run: Run): Promise<BasketData | null> {
  if (!run.panelPending) {
    try {
      return await deps.loadBasket([t], true, 0);
    } catch (e) {
      if (!(e instanceof PanelPending)) throw e;
      run.panelPending = true;
    }
  }
  return deps.loadBasket([t], false);
}

async function loadOne(t: string, deps: ProDeps, run: Run): Promise<Loaded> {
  const basket = await basketOf(t, deps, run);
  // No Nifty 50 in the store (it is down or pausing): a read to try again, not a stock without prices.
  if (!basket) throw new Error("no benchmark");
  const mx = basket.stocks.find((s) => s.ticker === t)?.mx ?? null;
  // The store turns every failed read into "no bars" too: asked now, as this read settles.
  const series = mx ? null : deps.storedSeries(t);
  if (series === "unread") throw new Error("price read failed or skipped");
  const days = mx?.ctx.bars.t;
  return {
    mx,
    lastDay: days?.length ? days[days.length - 1] : null,
    fall: mx ? yearFall(mx) : null,
    fall3: mx ? fallOver(mx, THREE_YEAR_DAYS, true) : null,
    series,
  };
}

// The price store's in-memory copy of a stock's bars (prices/store.ts `load`, read by storedDailyBars):
// a series it found is held, "no series" (or one too stale to use) is held as null for a minute, and
// a read that failed or was skipped is not held at all. Same key and lifetime as the store's.
const STORE_BARS_KEY = (t: string) => `store2:${t}:ohlc`;
const STORE_TTL_MS = 30 * 60 * 1000;

/** What the price store last answered for a stock's bars on this instance (see StoredSeries). */
export function storedSeriesOf(t: string): StoredSeries {
  const held = peekCached<unknown>(STORE_BARS_KEY(t), STORE_TTL_MS);
  return held === undefined ? "unread" : held === null ? "none" : "short";
}

/**
 * One pass over an industry's list: each stock read a few at a time (the store's gate lets two
 * database reads through at a time), its result kept in `got` as it lands (null: the read failed,
 * so the stock is still loading). The pass carries on after an ask's deadline, kept alive past the
 * response, so the next ask answers from everything it has read by then.
 */
type Pass = { got: Map<string, Loaded | null>; run: Run; done: Promise<void> };

// The pass running for each list, per deps (one set of real deps; each test has its own): a second
// ask while one runs joins it instead of starting another. A new ask after it ends starts a new
// pass, which answers at once for every stock the store's caches already hold.
const passes = new WeakMap<ProDeps, Map<string, Pass>>();

function passFor(tickers: string[], deps: ProDeps): Pass {
  let byList = passes.get(deps);
  if (!byList) passes.set(deps, (byList = new Map()));
  const key = tickers.join(",");
  const running = byList.get(key);
  if (running) return running;
  const pass: Pass = { got: new Map(), run: { panelPending: false }, done: Promise.resolve() };
  let next = 0;
  pass.done = Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, tickers.length) }, async () => {
      while (next < tickers.length) {
        const t = tickers[next++];
        const got = await loadOne(t, deps, pass.run).catch(() => null);
        pass.got.set(t, got);
      }
    }),
  ).then(
    () => void byList.delete(key),
    () => void byList.delete(key),
  );
  byList.set(key, pass);
  return pass;
}

/** Each ticker's prices as read by the deadline (null: still loading), from the list's pass, started or joined. */
async function readAll(tickers: string[], deps: ProDeps): Promise<{ got: Map<string, Loaded | null>; panelPending: boolean }> {
  const deadline = Date.now() + (deps.budgetMs ?? PRICES_BUDGET_MS);
  const pass = passFor(tickers, deps);
  // Past the deadline the pass carries on after the response (byDeadline keeps it alive with after()).
  await byDeadline(pass.done.then(() => true), deadline);
  return { got: new Map(pass.got), panelPending: pass.run.panelPending };
}

export type Filled = {
  rows: ProRow[];
  pending: string[];
  asOf: { prices: string | null; holdings: string | null };
  /** The industry comparison (RS vs industry) was still being built. */
  panelLoading: boolean;
  /** The shareholding couldn't be read: every ownership column reads "not available right now". */
  holdingsDown: boolean;
};

/**
 * Adds the deepest falls over 1 and 3 years, the technical filters and readings, and the shareholding
 * to rows from proTableCompanies (whose returns and 52-week columns are the price figures already).
 * Returns new rows (the ones passed in are left as they are), the stocks whose bars are still
 * loading, the as-of days (`prices`: the last stored close the readings run to), and what was still
 * loading or down (the industry comparison, the shareholding).
 */
export async function fillMarket(rows: ProRow[], deps: ProDeps): Promise<Filled> {
  const tickers = rows.map((r) => r.ticker);
  const [read, holdings] = await Promise.all([readAll(tickers, deps), deps.holdings(tickers).catch(() => null)]);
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

    // Stored bars: the technical filters and readings and the deepest falls
    const got = read.got.get(r.ticker) ?? null;
    if (!got) {
      blank(PRICE_IDS, LOADING);
      waiting = true;
    } else {
      if (got.mx) {
        fillPrices(values, why, got.mx);
        const own: [string, number | null, string][] = [
          ["maxFall1y", got.fall, TOO_NEW],
          ["maxFall3y", got.fall3, UNDER_3Y],
        ];
        for (const [id, v, reason] of own) {
          if (fin(v)) {
            values[id] = r4(v);
            delete why[id];
          } else blank([id], reason);
        }
      } else blank(PRICE_IDS, got.series === "short" ? TOO_NEW : NO_PRICES);
      if (got.mx && got.lastDay && (!pricesAsOf || got.lastDay > pricesAsOf)) pricesAsOf = got.lastDay;
    }

    // Ownership
    if (!holdings) blank(OWN_IDS, HOLDINGS_DOWN);
    else {
      const h = holdings.get(r.ticker);
      fillOwnership(values, why, r.ticker, h);
      if (h && (!holdingsAsOf || h.quarter > holdingsAsOf)) holdingsAsOf = h.quarter;
    }

    if (waiting) pending.push(r.ticker);
    return { ...r, values, why };
  });
  return {
    rows: out,
    pending,
    asOf: { prices: pricesAsOf, holdings: holdingsAsOf },
    panelLoading: read.panelPending,
    holdingsDown: !holdings,
  };
}

/**
 * Whether a table is not complete yet, so it is not kept and the view asks again: stocks still
 * loading, the price statistics or the industry comparison still being built, or the shareholding
 * down (a blank that would otherwise be kept for the day). The returns and 52-week columns come with
 * the company table, so they never leave a table partial: before the price figures' first run they
 * read "not worked out yet", and the figures' day in the cache key makes their arrival a new table.
 */
export function isPartial(f: Pick<Filled, "pending" | "panelLoading" | "holdingsDown">, riskLoading: boolean): boolean {
  return f.pending.length > 0 || riskLoading || f.panelLoading || f.holdingsDown;
}

// ---------------------------------------------------------------- the cached table

/** The real sources (exported for scripts that time the build). */
export const PRO_DEPS: ProDeps = {
  loadBasket,
  holdings: latestHoldings,
  storedSeries: storedSeriesOf,
};

async function assemble(slug: string): Promise<ProTableData | null> {
  await ensureFinancials();
  await ensureRiskStats();
  const sector = getSector(slug);
  const base = proTableCompanies(slug);
  if (!sector || !base) return null;
  const filled = await fillMarket(base, PRO_DEPS);
  const figures = dataAsOf();
  const partial = isPartial(filled, riskStatsLoading());
  // "Prices to": the price figures' day (the returns and 52-week columns run to it; the readings' bars
  // end on the same close once the evening's figures are written). Before their first run, the day the
  // readings' bars end on.
  const asOf = { figures: isoDay(figures) ?? figures, prices: figuresDay() ?? filled.asOf.prices, holdings: filled.asOf.holdings };
  return { slug, name: sector.name, asOf, rows: filled.rows, pending: filled.pending, partial };
}

// Outside a Next server (a script) unstable_cache has no cache and throws: build without it.
const noNextCache = (e: unknown) => e instanceof Error && e.message.includes("incrementalCache missing");

// The finished tables, kept in the shared data cache. The table is never BUILT inside unstable_cache:
// an unstable_cache called inside another one skips the shared cache (Next's isNestedUnstableCache),
// so the company table, the price store's series and the risk statistics the build reads would each
// be worked out again from the database, lose their time budgets, and leave the table blank and
// partial on every ask. So the build runs outside, and this cache only stores what it hands over:
// its callback answers the table being stored (`handing`) and throws NotKept otherwise, which makes a
// lookup a plain read that stores nothing. The key holds the price store's last close (the Nifty 50's,
// the day the readings run to), the company table's date and the price figures' day (the returns and
// 52-week columns: written after the daily top-up, so for a while the store can be a day ahead of
// them), so the evening's top-up, its figures or a newly published run is each a new entry; with no
// clock and no tag an entry never goes stale, so Next never re-runs the callback in the background
// (it would only throw NotKept).
class NotKept extends Error {}
const handing = new Map<string, ProTableData>();
const handKey = (slug: string, day: string, figures: string, priceDay: string) => `${slug}|${day}|${figures}|${priceDay}`;
const keptTable = unstable_cache(
  async (slug: string, day: string, figures: string, priceDay: string): Promise<ProTableData> => {
    const data = handing.get(handKey(slug, day, figures, priceDay));
    if (!data) throw new NotKept();
    return data;
  },
  // v5: returns and 52-week columns from the company table's price figures.
  ["pro-table-v5"],
  { revalidate: false },
);

/** An industry's finished table when this trading day's is already kept, else null: a plain read that builds nothing. */
export async function keptProTable(slug: string): Promise<ProTableData | null> {
  const day = (await lastTradingDay().catch(() => null))?.slice(0, 10);
  if (!day) return null;
  return keptTable(slug, day, dataAsOf(), figuresDay() ?? "none").catch(() => null);
}

/**
 * An industry's (or index's) Pro table, null for an unknown or muted one. Kept in the shared data cache
 * per last close, company-table date and price-figures day only when complete (not `partial`): a
 * partial answer goes out as it is and the next ask builds again.
 */
export async function buildProTable(slug: string): Promise<ProTableData | null> {
  // An unknown or muted slug answers null before any cache entry is made, so junk addresses add none.
  await ensureFinancials();
  const sector = getSector(slug);
  if (!sector || sector.muted) return null;
  const day = (await lastTradingDay().catch(() => null))?.slice(0, 10);
  // No last close (the store and Yahoo both down): build, but keep nothing under an unknown day.
  if (!day) return assemble(slug);
  const figures = dataAsOf();
  // "none" before the figures' first run: their arrival is then a new entry.
  const priceDay = figuresDay() ?? "none";
  try {
    return await keptTable(slug, day, figures, priceDay);
  } catch (e) {
    if (noNextCache(e)) return assemble(slug);
    if (!(e instanceof NotKept)) throw e;
  }
  const data = await assemble(slug);
  if (data && !data.partial) {
    const key = handKey(slug, day, figures, priceDay);
    handing.set(key, data);
    try {
      await keptTable(slug, day, figures, priceDay);
    } catch (e) {
      // Not stored (the data cache refused it): the answer still goes out; the next ask builds again.
      console.warn(`pro tables: ${slug} built but not kept`, e instanceof Error ? e.message : e);
    } finally {
      handing.delete(key);
    }
  }
  return data;
}
