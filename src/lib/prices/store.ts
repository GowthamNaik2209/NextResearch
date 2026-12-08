// Reading the price store (prisma/schema.prisma PriceSeries/PriceBar, filled by ./refresh.ts): a
// stock's or benchmark's chart for a range, in the shape the Yahoo loaders return, so callers can
// use either. Null when the store can't serve it (no series yet, a range it doesn't keep, or bars
// so old the daily top-up must have stopped), and the caller then fetches Yahoo as before.
//
// Which callers read the store first: the baskets (backtests, industry figures, the rule-based
// lists and the projections' price statistics). The stock pop-up's charts still fetch Yahoo first,
// for the day's live moves, and fall back to the store. A basket's backtest reads all its stocks
// together first (startStoredChartsBatch); loaders that ask stock by stock for hundreds of stocks
// gather their asks into batches (batchedBasketCharts). Cutting a range from the bars is ./shape.ts.
import { unstable_cache } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { cached, peekCached, shareInflight } from "@/lib/live/cache";
import { MAX_QUOTE_AGE_DAYS } from "@/lib/live/freshness";
import { getChartWithFallback, getOhlcChart, getSymbolChart, type ChartData, type ChartRange, type OhlcData } from "@/lib/live/yahoo";
import { STORE_DAYS, storedRange, toCandles, toPoints, type StoredBar } from "./bars";
import { createReadGate, ReadTimedOut, StorePaused } from "./read-gate";
import { chartOf, shapeStored, withLastDay, type Loaded, type Shaped } from "./shape";
import { asLoaded, batchReader, gatedChunks, settledBatch, startBatch, type BatchDeps, type ChunkRows, type HeldWindow, type WatchedBatch } from "./batch";

const DAY = 86_400_000;
// The store moves once a day, in the evening top-up. An instance's in-memory copy may be TTL_MS old
// (it then asks the shared cache again, which the top-up expires after each chunk it writes). From
// 19:25 to 20:45 IST, while the top-up writes and the jobs after it read (baskets 20:00, landing
// 20:15, signal alerts 20:30), only TOP_UP_TTL_MS: a warm instance picks up a chunk's bars within a
// minute instead of backtesting on the day before's for half an hour. The age is judged when a
// series is read, so a copy taken before the window is dropped once it opens.
const TTL_MS = 30 * 60 * 1000;
const TOP_UP_TTL_MS = 60_000;
const TOP_UP_FROM_UTC_MIN = 13 * 60 + 55; // 19:25 IST
const TOP_UP_TO_UTC_MIN = 15 * 60 + 15; // 20:45 IST

/** How old an in-memory copy of a series may be at `now`. */
export function memoryTtlMs(now = Date.now()): number {
  const d = new Date(now);
  const m = d.getUTCHours() * 60 + d.getUTCMinutes();
  return m >= TOP_UP_FROM_UTC_MIN && m < TOP_UP_TO_UTC_MIN ? TOP_UP_TTL_MS : TTL_MS;
}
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
/** One database read through this instance's price-store gate (other readers of the bars, as ./episodes.ts). */
export const gatedStoreRead = gate.run;
/** This instance is skipping the store after a slow read, so price histories it fetches now may be Yahoo's. */
export const priceStorePaused = () => gate.paused();

type SeriesRow = {
  source: string;
  exchange: string;
  lastDay: string | null;
  days: string[] | null;
  closes: number[] | null;
  opens?: (number | null)[] | null;
  highs?: (number | null)[] | null;
  lows?: (number | null)[] | null;
  volumes?: (number | null)[] | null;
};

/**
 * A series' whole stored span (every range is cut from it), read from the database at most about
 * once a day across all server instances: reads are the bulk of the database's egress, and the
 * store only moves when the daily top-up writes (which expires PRICES_TAG). An error, or a series
 * too short to chart, is never cached: the next read tries again. One query: the series' row and its
 * bars as arrays (one row back, rather than a row per bar after a second round trip).
 */
async function readSeries(key: string, candles: boolean): Promise<Loaded & { lastDay: string }> {
  const fromDay = new Date(Date.now() - STORE_DAYS * DAY).toISOString().slice(0, 10);
  const ohlcv = candles
    ? Prisma.sql`, array_agg(p.open ORDER BY p.day) AS opens, array_agg(p.high ORDER BY p.day) AS highs,
        array_agg(p.low ORDER BY p.day) AS lows, array_agg(p.volume ORDER BY p.day) AS volumes`
    : Prisma.empty;
  const [s] = await oneRead(
    () => prisma.$queryRaw<SeriesRow[]>`
      SELECT s.source, s.exchange, to_char(s."lastDay", 'YYYY-MM-DD') AS "lastDay", b.*
      FROM "PriceSeries" s
      LEFT JOIN LATERAL (
        SELECT array_agg(to_char(p.day, 'YYYY-MM-DD') ORDER BY p.day) AS days, array_agg(p.close ORDER BY p.day) AS closes ${ohlcv}
        FROM "PriceBar" p
        WHERE p.key = s.key AND p.day >= ${fromDay}::date
      ) b ON true
      WHERE s.key = ${key}`,
  );
  if (!s?.lastDay || !s.days || !s.closes || s.days.length < 2) throw new NoSeries(key);
  const closes = s.closes;
  const bars = s.days.map((t, i) => ({ t, o: s.opens?.[i] ?? null, h: s.highs?.[i] ?? null, l: s.lows?.[i] ?? null, c: closes[i], v: s.volumes?.[i] ?? null }));
  return { source: s.source, exchange: s.exchange === "BSE" ? "BSE" : "NSE", bars, lastDay: `${s.lastDay}T00:00:00.000Z` };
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
  return cached(`store2:${key}:${candles ? "ohlc" : "c"}`, memoryTtlMs(), async () => {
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

// Reading many series at once (startStoredChartsBatch, ./batch.ts). One query a chunk of about
// BATCH_ROWS bar rows (a 1M read: ~100 series a chunk; 1Y ~23; 5Y ~4), chunks one after another (a
// single turn at the gate). The time goes on sending the rows, not on the database (25,000 rows take
// ~10 ms there, 5-25 s over a slow link): 12,000-row chunks (1Y ~45 series) kept missing the 15 s
// deadline over a slow link, and a chunk that misses it leaves its stocks to be read one by one, so
// chunks are half that. A chunk slower than BATCH_CHUNK_TIMEOUT_MS doesn't pause the store.
const BATCH_ROWS = 6_000;
const BATCH_KEYS = 200;
const BATCH_CHUNK_TIMEOUT_MS = 15_000;

type ChunkRow = { key: string; source: string; exchange: string; lastDay: string | null; days: string[] | null; closes: number[] | null };

/** Some series and their closes from `fromDay` on, one row a series (days as YYYY-MM-DD text). */
async function queryChunk(keys: string[], fromDay: string): Promise<ChunkRows> {
  const rows = await prisma.$queryRaw<ChunkRow[]>`
    SELECT s.key, s.source, s.exchange, to_char(s."lastDay", 'YYYY-MM-DD') AS "lastDay", b.days, b.closes
    FROM "PriceSeries" s
    LEFT JOIN LATERAL (
      SELECT array_agg(to_char(p.day, 'YYYY-MM-DD') ORDER BY p.day) AS days, array_agg(p.close ORDER BY p.day) AS closes
      FROM "PriceBar" p
      WHERE p.key = s.key AND p.day >= ${fromDay}::date
    ) b ON true
    WHERE s.key = ANY(${keys})`;
  return Object.fromEntries(rows.map((r) => [r.key, { source: r.source, exchange: r.exchange, lastDay: r.lastDay, days: r.days ?? [], closes: r.closes ?? [] }]));
}
const gatedChunk = gatedChunks(gate, queryChunk, BATCH_CHUNK_TIMEOUT_MS);
// Shared by every instance like a single series (the daily top-up expires PRICES_TAG), keyed on the
// chunk's keys and day, which the same basket asks for in the same chunks all day.
const sharedChunk = unstable_cache(gatedChunk, ["price-store-window-v1"], { revalidate: SHARED_REVALIDATE_SECONDS, tags: [PRICES_TAG] });

const batchDeps: BatchDeps = {
  held: (key, days) => {
    const whole = peekCached<Loaded | null>(`store2:${key}:c`, memoryTtlMs());
    if (whole) return whole;
    const w = peekCached<HeldWindow | null>(`store2w:${key}:${days}`, memoryTtlMs());
    return w ? asLoaded(w) : null;
  },
  hold: (key, days, w) => void cached(`store2w:${key}:${days}`, memoryTtlMs(), async () => w),
  // Two batches over the same stocks at once (a page's re-ask while the first still reads, or two
  // viewers) share the chunk being read rather than each sending its rows.
  readChunk: (keys, fromDay) =>
    shareInflight(`price-store-chunk:${fromDay}:${keys.join(",")}`, () =>
      sharedChunk(keys, fromDay).catch((e: unknown) => (noNextCache(e) ? gatedChunk(keys, fromDay) : Promise.reject(e))),
    ),
  failed: (keys, e) => {
    if (e instanceof ReadTimedOut) console.warn(`price store: reading ${keys.length} series together took over ${BATCH_CHUNK_TIMEOUT_MS / 1000}s; reading them one by one`);
    else readFailed(`${keys.length} series`, e);
  },
  rows: BATCH_ROWS,
  maxKeys: BATCH_KEYS,
};
const unsharedDeps: BatchDeps = { ...batchDeps, readChunk: (keys, fromDay) => shareInflight(`price-store-chunk:${fromDay}:${keys.join(",")}`, () => gatedChunk(keys, fromDay)) };

/**
 * Starts reading many series' closes for a range from the store (./batch.ts startBatch), for a
 * basket of hundreds of stocks: reading them stock by stock took minutes on a cold instance. Each chart is
 * the one storedChart(key, range) answers. The handle's map fills as each chunk lands; a key
 * settled without a chart (no stored chart, or a chunk that failed) is for the caller to fetch the
 * single-stock way. `shared: false`: the chunks go straight to the database, not through the shared
 * cache (for keys gathered from one moment's asks, which no other call groups the same way).
 */
export function startStoredChartsBatch(keys: string[], range: ChartRange, opts: { shared?: boolean } = {}): WatchedBatch {
  if (Date.now() < absentUntil) return settledBatch(keys);
  return startBatch(keys, range, opts.shared === false ? unsharedDeps : batchDeps);
}

// How long batchedBasketCharts gathers asks into one batch. Callers ask from 8-10 workers at once,
// each between its own cache lookups, so a few tens of ms collects most of a round of asks.
const GATHER_MS = 25;

/**
 * basketChart for loaders that ask stock by stock for many stocks, each behind its own shared-cache
 * entry (the landing movers, the projections' price statistics, the rule-based lists' histories):
 * when those entries miss together (after the nightly top-up), the misses asked at about the same
 * time are read as one batch (./batch.ts batchReader), a chunk query per few series instead of a
 * query per stock. The chunks aren't kept in the shared cache: the callers keep each stock's result
 * themselves. Each chart is the one basketChart(ticker, range) answers: a stock the batch has no
 * chart for is read the single-stock way (the store, then Yahoo).
 */
export function batchedBasketCharts(range: ChartRange): (ticker: string) => Promise<ChartData | null> {
  return batchReader((keys) => startStoredChartsBatch(keys, range, { shared: false }), (t) => basketChart(t, range), { waitMs: GATHER_MS });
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
