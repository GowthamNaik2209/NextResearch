// Reading the price store (prisma/schema.prisma PriceSeries/PriceBar, filled by ./refresh.ts): a
// stock's or benchmark's chart for a range, in the shape the Yahoo loaders return, so callers can
// use either. Null when the store can't serve it (no series yet, a range it doesn't keep, or bars
// so old the daily top-up must have stopped), and the caller then fetches Yahoo as before.
//
// Which callers read the store first: the baskets (backtests, industry figures, the rule-based
// lists and the projections' price statistics). The stock pop-up's charts still fetch Yahoo first,
// for the day's live moves, and fall back to the store. A basket's backtest reads all its stocks
// together first (storedChartsBatch). Cutting a range from the bars is ./shape.ts.
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { cached, peekCached } from "@/lib/live/cache";
import { MAX_QUOTE_AGE_DAYS } from "@/lib/live/freshness";
import { getChartWithFallback, getOhlcChart, getSymbolChart, type ChartData, type ChartRange, type OhlcData } from "@/lib/live/yahoo";
import { STORE_DAYS, storedRange, toCandles, toPoints, type StoredBar } from "./bars";
import { createReadGate, ReadTimedOut, StorePaused } from "./read-gate";
import { batchWindowDays, chartOf, shapeStored, storedChartFrom, windowCovers, withLastDay, type Loaded, type Shaped } from "./shape";

const DAY = 86_400_000;
// The store moves once a day: an instance's in-memory copy may be this old (it asks the shared cache
// again after it; the daily top-up expires that).
const TTL_MS = 30 * 60 * 1000;
// Next's shared data cache: the daily top-up expires this tag; the clock catches a hand-run
// scripts/refresh-prices.ts (or a top-up that couldn't expire it) within a day.
export const PRICES_TAG = "price-store";
const SHARED_REVALIDATE_SECONDS = 24 * 60 * 60;

// The database gate (./read-gate.ts). At most READS_AT_ONCE store queries per instance, counted until
// each query really ends: background work (the projections' statistics, a rule-based list build)
// reads hundreds of series, and must leave the rest of the instance's small database pool
// (src/lib/prisma.ts, 5) to page queries. A read takes milliseconds, so they queue briefly.
// A query slower than READ_TIMEOUT_MS gives up and the caller fetches Yahoo (as slow a deadline as
// Yahoo's own); the deadline times the query, not the wait for a turn. After such a miss the store
// is skipped for PAUSE_MS on this instance, so a slow database isn't handed more reads to choke on.
const READS_AT_ONCE = 2;
const READ_TIMEOUT_MS = 8000;
const PAUSE_MS = 60_000;
const gate = createReadGate({ atOnce: READS_AT_ONCE, timeoutMs: READ_TIMEOUT_MS, pauseMs: PAUSE_MS, holdMaxMs: 60_000 });
const oneRead = gate.run;
/** This instance is skipping the store after a slow read, so price histories it fetches now may be Yahoo's. */
export const priceStorePaused = () => gate.paused();

/**
 * A series' whole stored span (every range is cut from it), read from the database at most about
 * once a day across all server instances: reads are the bulk of the database's egress, and the
 * store only moves when the daily top-up writes (which expires PRICES_TAG). An error, or a series
 * too short to chart, is never cached: the next read tries again.
 */
async function readSeries(key: string, candles: boolean): Promise<Loaded & { lastDay: string }> {
  const s = await oneRead(() => prisma.priceSeries.findUnique({ where: { key }, select: { source: true, exchange: true, lastDay: true } }));
  if (!s?.lastDay) throw new NoSeries(key);
  const from = new Date(Date.now() - STORE_DAYS * DAY);
  const rows = await oneRead(() =>
    prisma.priceBar.findMany({ where: { key, day: { gte: from } }, orderBy: { day: "asc" }, select: { day: true, close: true, open: candles, high: candles, low: candles, volume: candles } }),
  );
  if (rows.length < 2) throw new NoSeries(key);
  const bars = rows.map((r) => ({ t: r.day.toISOString().slice(0, 10), o: r.open ?? null, h: r.high ?? null, l: r.low ?? null, c: r.close, v: r.volume ?? null }));
  return { source: s.source, exchange: s.exchange === "BSE" ? "BSE" : "NSE", bars, lastDay: s.lastDay.toISOString() };
}
const sharedLoad = unstable_cache(readSeries, ["price-store-v1"], { revalidate: SHARED_REVALIDATE_SECONDS, tags: [PRICES_TAG] });
// Outside a Next server (scripts/*) unstable_cache has no cache to use and throws; read the database
// directly there, or every script read would fall through to live Yahoo prices (today's session
// included) and disagree with the site.
const noNextCache = (e: unknown) => e instanceof Error && e.message.includes("incrementalCache missing");

class NoSeries extends Error {
  constructor(key: string) {
    super(`price store: no series for ${key}`);
  }
}

/**
 * A series' stored bars (kept in memory a while in front of the shared cache), or null. `candles`:
 * with open/high/low/volume too; the line charts (every basket read) need only the closes.
 */
function load(key: string, candles: boolean): Promise<Loaded | null> {
  return cached(`store2:${key}:${candles ? "ohlc" : "c"}`, TTL_MS, async () => {
    const got = await sharedLoad(key, candles)
      .catch((e: unknown) => (noNextCache(e) ? readSeries(key, candles) : Promise.reject(e)))
      .catch((e: unknown) => {
        if (e instanceof NoSeries) return null;
        throw e;
      });
    // Stale: the top-up has stopped for this series (or altogether); Yahoo is the better answer.
    if (!got || Date.now() - new Date(got.lastDay).getTime() > MAX_QUOTE_AGE_DAYS * DAY) return null;
    return { source: got.source, exchange: got.exchange, bars: got.bars };
  });
}

// The tables don't exist yet (code deployed before its migration): skip the store for a while
// instead of failing, and logging, every read.
let absentUntil = 0;

// A store read that failed: the caller fetches Yahoo instead. One line per slow read (at most
// READS_AT_ONCE per pause), none for the skipped ones.
function readFailed(what: string, e: unknown): null {
  if ((e as { code?: string })?.code === "P2021") absentUntil = Date.now() + 10 * 60_000;
  else if (e instanceof ReadTimedOut) console.warn(`price store: reading ${what} took over ${READ_TIMEOUT_MS / 1000}s; using Yahoo on this instance for ${PAUSE_MS / 1000}s`);
  else if (!(e instanceof StorePaused)) console.error(`price store: reading ${what} failed`, e);
  return null;
}

async function storedBars(key: string, range: ChartRange, candles: boolean, dailyOnly = false): Promise<Shaped | null> {
  // A pause (gate) only skips database reads: series already held in memory or the shared cache still answer.
  if (!storedRange(range) || Date.now() < absentUntil) return null;
  const got = await load(key, candles).catch((e: unknown) => readFailed(key, e));
  return got ? shapeStored(key, range, got, dailyOnly) : null;
}

/** A stock's or benchmark's closes for a range from the store, or null. */
export async function storedChart(key: string, range: ChartRange): Promise<ChartData | null> {
  const s = await storedBars(key, range, false);
  return s ? chartOf(range, s) : null;
}

// Reading many series at once (storedChartsBatch): the bar rows one query returns stay near
// BATCH_ROWS (a 1M read asks for ~180 series a query, 1Y for ~18, 5Y for 3). The time goes on
// sending the rows, not on the database (25,000 rows take ~10 ms there, and 5-25 s over a slow
// link), and a query past READ_TIMEOUT_MS would pause the store on this instance.
const BATCH_ROWS = 5_000;
const BATCH_KEYS = 200;

/**
 * Many series' closes for a range from the store in a few queries (through the gate), for a basket
 * of hundreds of stocks: two reads per stock took minutes on a cold instance. Each chart is the one storedChart(key, range) answers; a key it would answer
 * null for (no series, stale, too short, a range the store doesn't keep) is absent, and so is one
 * whose read failed, so the caller fetches it the single-stock way. Series already held in memory
 * answer from there; the ones read here are held a while too (the range's window only).
 */
export async function storedChartsBatch(keys: string[], range: ChartRange): Promise<Map<string, ChartData>> {
  const out = new Map<string, ChartData>();
  const days = batchWindowDays(range);
  if (days == null || Date.now() < absentUntil) return out;
  const put = (key: string, got: Loaded) => {
    const c = storedChartFrom(key, range, got);
    if (c) out.set(key, c);
  };
  const toRead: string[] = [];
  for (const key of new Set(keys)) {
    // A whole series storedChart read (the same answer), else one an earlier batch read for this window.
    const got = peekCached<Loaded | null>(`store2:${key}:c`, TTL_MS) ?? peekCached<Loaded | null>(`store2w:${key}:${days}`, TTL_MS);
    if (got) put(key, got);
    else toRead.push(key);
  }
  if (!toRead.length) return out;
  const now = Date.now();
  const windowFrom = now - days * DAY;
  // Which series are fresh (as load() judges them), BATCH_KEYS a query; then their bars, about
  // BATCH_ROWS a query.
  type Series = { key: string; source: string; exchange: string; lastDay: Date | null };
  const readSeriesRows = (chunk: string[]) =>
    oneRead(() => prisma.priceSeries.findMany({ where: { key: { in: chunk } }, select: { key: true, source: true, exchange: true, lastDay: true } })).catch(
      (e: unknown): Series[] => readFailed(`${chunk.length} series`, e) ?? [],
    );
  const fresh = (await Promise.all(chunked(toRead, BATCH_KEYS).map(readSeriesRows))).flat().filter((s) => s.lastDay && now - s.lastDay.getTime() <= MAX_QUOTE_AGE_DAYS * DAY);
  const perQuery = Math.max(1, Math.min(BATCH_KEYS, Math.floor(BATCH_ROWS / Math.ceil((days * 5) / 7))));
  await Promise.all(
    chunked(fresh, perQuery).map(async (chunk) => {
      const bars = await readBars(chunk.map((s) => s.key), windowFrom).catch((e: unknown) => readFailed(`${chunk.length} series' bars`, e));
      for (const s of chunk) {
        const list = bars?.get(s.key);
        const lastT = list?.[list.length - 1]?.t;
        // A series whose bars stop well before its last day (the window may have cut its range) is read on its own.
        if (!list || !lastT || !windowCovers(range, days, windowFrom, lastT)) continue;
        const got: Loaded = { source: s.source, exchange: s.exchange === "BSE" ? "BSE" : "NSE", bars: list };
        void cached(`store2w:${s.key}:${days}`, TTL_MS, async () => got);
        put(s.key, got);
      }
    }),
  );
  return out;
}

function chunked<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Some series' daily closes from `windowFrom` (ms) on, in one query. */
async function readBars(keys: string[], windowFrom: number): Promise<Map<string, StoredBar[]>> {
  const rows = await oneRead(() =>
    prisma.priceBar.findMany({
      where: { key: { in: keys }, day: { gte: new Date(windowFrom) } },
      orderBy: [{ key: "asc" }, { day: "asc" }],
      select: { key: true, day: true, close: true },
    }),
  );
  const bars = new Map<string, StoredBar[]>();
  for (const r of rows) {
    let list = bars.get(r.key);
    if (!list) bars.set(r.key, (list = []));
    list.push({ t: r.day.toISOString().slice(0, 10), o: null, h: null, l: null, c: r.close, v: null });
  }
  return bars;
}

/** A stock's candles for a range from the store, or null (also for a closes-only series). */
export async function storedOhlc(key: string, range: ChartRange): Promise<OhlcData | null> {
  const s = await storedBars(key, range, true);
  const candles = s && s.source !== "screener" ? toCandles(s.bars) : null;
  if (!s || !candles) return null;
  return { range, interval: s.interval, bars: candles, points: withLastDay(toPoints(s.bars), s.lastDay), source: "yahoo", exchange: s.exchange };
}

// ---------------------------------------------------------------- the callers' loaders

/** A stock's or benchmark's daily closes over a range from the store (no weekly roll-up), or null. */
export async function storedDailyChart(key: string, range: ChartRange): Promise<{ t: string; c: number }[] | null> {
  const s = await storedBars(key, range, false, true);
  return s ? withLastDay(toPoints(s.bars), s.lastDay) : null;
}

/**
 * A stock's daily bars over a range from the store, with open/high/low/volume where its source has
 * them (a Screener series has closes and volumes only), or null. The signal backtests read these.
 */
export async function storedDailyBars(key: string, range: ChartRange): Promise<{ source: string; bars: StoredBar[] } | null> {
  const s = await storedBars(key, range, true, true);
  return s ? { source: s.source, bars: s.bars } : null;
}

/** Baskets: the store first, then Yahoo (and Screener) as before. */
export async function basketChart(ticker: string, range: ChartRange): Promise<ChartData | null> {
  return (await storedChart(ticker, range)) ?? getChartWithFallback(ticker, range);
}

/** Baskets' benchmark lines (the Nifty 50): the store first, then Yahoo. */
export async function basketSymbolChart(symbol: string, range: ChartRange): Promise<ChartData | null> {
  return (await storedChart(symbol, range)) ?? getSymbolChart(symbol, range);
}

/** The stock pop-up: Yahoo first (today's moves), the store when Yahoo has nothing. */
export async function liveChart(ticker: string, range: ChartRange): Promise<ChartData | null> {
  return (await getChartWithFallback(ticker, range)) ?? storedChart(ticker, range);
}

export async function liveOhlc(ticker: string, range: ChartRange): Promise<OhlcData | null> {
  return (await getOhlcChart(ticker, range)) ?? storedOhlc(ticker, range);
}

export async function liveSymbolChart(symbol: string, range: ChartRange): Promise<ChartData | null> {
  return (await getSymbolChart(symbol, range)) ?? storedChart(symbol, range);
}
