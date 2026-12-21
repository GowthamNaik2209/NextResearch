// Reading the price store (prisma/schema.prisma PriceSeries/PriceBar, filled by ./refresh.ts): a
// stock's or benchmark's chart for a range, in the shape the Yahoo loaders return. The store is the
// one source of every past price the site shows: the stocks' period figures (./figures.ts) are worked
// from the same bars, to the same last close, so a chart, a backtest and a figure beside them never
// disagree. Every reader here therefore answers from the store alone, in one of three ways:
// - a chart: the store's bars for the range;
// - null: the store has nothing to chart (no series, too few bars, a series whose top-up stopped
//   more than MAX_QUOTE_AGE_DAYS ago, or a range the store doesn't keep);
// - a throw (StoreUnreadable): the store couldn't be read just now (a failed or slow query, the gate
//   pausing after one, the tables not there yet). Nothing is filled in from Yahoo, whose closes run
//   to another day (today's session included) and would mix two days in one figure. So a caller must
//   not keep a throw as an answer: it leaves the stock as still loading, or fails the request, and
//   asks again later.
//
// Who reads what: the baskets (backtests, industry figures, the rule-based lists, the projections'
// price statistics), the landing page's returns, the signal backtests and the stock pop-up's charts
// all read the store for every range it keeps (1M to 5Y, ./bars.ts storedRange). Yahoo is left only
// for what the store doesn't keep: the pop-up's "All" range (popupChart, popupOhlc, popupSymbolChart)
// and its live price tag, which the browser lays over the last close and labels as live. A basket's
// backtest reads all its stocks together first (startStoredChartsBatch); loaders that ask stock by
// stock for hundreds of stocks gather their asks into batches (batchedBasketCharts). Cutting a range
// from the bars is ./shape.ts.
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
// The store moves once a day, in the afternoon: the index job and the top-up. An instance's in-memory
// copy may be TTL_MS old (it then asks the shared cache again, which both expire after each chunk they
// write). From 15:40 to 17:45 IST, while they write and the jobs after them read (indices 15:45-16:05,
// stocks 16:15-16:41, baskets 17:00, landing 17:15, signal alerts 17:30), and from 19:25 to 20:45 IST
// (the backup slots and the evening re-read, then the baskets', landing's and alerts' backups), only TOP_UP_TTL_MS: a warm instance picks
// up a chunk's bars within a minute instead of backtesting on the day before's for half an hour. The
// age is judged when a series is read, so a copy taken before a window is dropped once it opens.
const TTL_MS = 30 * 60 * 1000;
const TOP_UP_TTL_MS = 60_000;
/** [from, to) in UTC minutes of the day. */
const TOP_UP_WINDOWS_UTC_MIN: readonly (readonly [number, number])[] = [
  [10 * 60 + 10, 12 * 60 + 15], // 15:40-17:45 IST
  [13 * 60 + 55, 15 * 60 + 15], // 19:25-20:45 IST
];

/** How old an in-memory copy of a series may be at `now`. */
export function memoryTtlMs(now = Date.now()): number {
  const d = new Date(now);
  const m = d.getUTCHours() * 60 + d.getUTCMinutes();
  return TOP_UP_WINDOWS_UTC_MIN.some(([from, to]) => m >= from && m < to) ? TOP_UP_TTL_MS : TTL_MS;
}
// Next's shared data cache: the daily top-up expires this tag; the clock catches a hand-run
// scripts/refresh-prices.ts (or a top-up that couldn't expire it) within a day.
export const PRICES_TAG = "price-store";
const SHARED_REVALIDATE_SECONDS = 24 * 60 * 60;

// The database gate (./read-gate.ts). At most READS_AT_ONCE store queries per instance, counted until
// each query really ends: background work (the projections' statistics, a rule-based list build)
// reads hundreds of series, and must leave the rest of the instance's small database pool
// (src/lib/prisma.ts, 5) to page queries. A read takes milliseconds, so they queue briefly.
// A query slower than READ_TIMEOUT_MS gives up and the read throws (the caller asks again later); the
// deadline times the query, not the wait for a turn. After such a miss the database is left alone for
// PAUSE_MS on this instance, so a slow database isn't handed more reads to choke on: series already
// held in memory or Next's shared cache still answer, the rest throw until the pause ends.
const READS_AT_ONCE = 2;
const READ_TIMEOUT_MS = 8000;
const PAUSE_MS = 60_000;
const gate = createReadGate({ atOnce: READS_AT_ONCE, timeoutMs: READ_TIMEOUT_MS, pauseMs: PAUSE_MS, holdMaxMs: 60_000 });
const oneRead = gate.run;
/** One database read through this instance's price-store gate (other readers of the bars, as ./episodes.ts). */
export const gatedStoreRead = gate.run;
/** This instance is leaving the store's database alone after a slow read: reads the caches can't answer throw for now. */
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
    // Stale: the top-up has stopped for this series (a suspended or delisted stock, or the top-up
    // altogether). Its last close is no longer the day the rest run to, so it charts nothing rather
    // than an old price shown as the latest.
    if (!got || Date.now() - new Date(got.lastDay).getTime() > MAX_QUOTE_AGE_DAYS * DAY) return null;
    return { source: got.source, exchange: got.exchange, bars: got.bars };
  });
}

// The tables don't exist yet (code deployed before its migration): skip the database for a while
// instead of failing, and logging, every read.
let absentUntil = 0;

/**
 * The store couldn't be read just now: a failed or slow query, the gate pausing after one, or the
 * tables not there yet. Not "no prices": the caller keeps nothing and asks again later.
 */
export class StoreUnreadable extends Error {
  constructor(what: string, cause?: unknown) {
    super(`price store: ${what} couldn't be read just now`, { cause });
  }
}

// A store read that failed. One line per slow read (at most READS_AT_ONCE per pause), none for the
// skipped ones.
function noteFailure(what: string, e: unknown): void {
  if ((e as { code?: string })?.code === "P2021") absentUntil = Date.now() + 10 * 60_000;
  else if (e instanceof ReadTimedOut) console.warn(`price store: reading ${what} took over ${READ_TIMEOUT_MS / 1000}s; leaving the database alone on this instance for ${PAUSE_MS / 1000}s`);
  else if (!(e instanceof StorePaused)) console.error(`price store: reading ${what} failed`, e);
}

/** A range's bars from the store; null when it has none to chart; throws StoreUnreadable when it couldn't be read. */
async function storedBars(key: string, range: ChartRange, candles: boolean, dailyOnly = false): Promise<Shaped | null> {
  if (!storedRange(range)) return null;
  if (Date.now() < absentUntil) throw new StoreUnreadable(key, "price store tables missing");
  // A pause (gate) only skips database reads: series already held in memory or the shared cache still answer.
  const got = await load(key, candles).catch((e: unknown) => {
    noteFailure(key, e);
    throw new StoreUnreadable(key, e);
  });
  return got ? shapeStored(key, range, got, dailyOnly) : null;
}

/** A stock's or benchmark's closes for a range from the store, or null; throws StoreUnreadable when it couldn't be read. */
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
    else noteFailure(`${keys.length} series`, e);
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
 * chart for (none stored, or a chunk that failed) is read the single-stock way, which throws
 * StoreUnreadable when the store still can't be read, so the caller keeps nothing for that stock.
 */
export function batchedBasketCharts(range: ChartRange): (ticker: string) => Promise<ChartData | null> {
  return batchReader((keys) => startStoredChartsBatch(keys, range, { shared: false }), (t) => basketChart(t, range), { waitMs: GATHER_MS });
}

/** A stock's candles for a range from the store, or null (also for a closes-only series); throws StoreUnreadable when it couldn't be read. */
export async function storedOhlc(key: string, range: ChartRange): Promise<OhlcData | null> {
  const s = await storedBars(key, range, true);
  const candles = s && s.source !== "screener" ? toCandles(s.bars) : null;
  if (!s || !candles) return null;
  return { range, interval: s.interval, bars: candles, points: withLastDay(toPoints(s.bars), s.lastDay), source: "yahoo", exchange: s.exchange };
}

// ---------------------------------------------------------------- the callers' loaders

/** A stock's or benchmark's daily closes over a range from the store (no weekly roll-up), or null; throws StoreUnreadable when it couldn't be read. */
export async function storedDailyChart(key: string, range: ChartRange): Promise<{ t: string; c: number }[] | null> {
  const s = await storedBars(key, range, false, true);
  return s ? withLastDay(toPoints(s.bars), s.lastDay) : null;
}

/**
 * A stock's daily bars over a range from the store, with open/high/low/volume where its source has
 * them (a Screener series has closes and volumes only), or null; throws StoreUnreadable when it
 * couldn't be read. The signal backtests read these.
 */
export async function storedDailyBars(key: string, range: ChartRange): Promise<{ source: string; bars: StoredBar[] } | null> {
  const s = await storedBars(key, range, true, true);
  return s ? { source: s.source, bars: s.bars } : null;
}

/**
 * Baskets and every figure worked from past closes (backtests, industry figures, the landing page's
 * returns, P/E history): the store alone. Null for a range it doesn't keep ("All") or a stock it has
 * no series for; throws StoreUnreadable when it couldn't be read.
 */
export async function basketChart(ticker: string, range: ChartRange): Promise<ChartData | null> {
  return storedChart(ticker, range);
}

/** Baskets' benchmark lines (the Nifty 50 and the other indices): the store alone, as basketChart. */
export async function basketSymbolChart(symbol: string, range: ChartRange): Promise<ChartData | null> {
  return storedChart(symbol, range);
}

// The stock pop-up's charts (src/app/api/stock/[ticker]/chart and /ohlc, src/app/api/benchmark/[id]/chart).
// Every range the store keeps (1M to 5Y) is the store's, ending on the last close like every figure
// beside it; the browser adds the live price tag on top (components/stock/merge.ts withLiveQuote),
// labelled as live. Only "All", which the store doesn't keep (it holds about five years), is Yahoo's.

/** A stock's line for the pop-up: the store for its ranges (null or a throw as storedChart), Yahoo for "All". */
export async function popupChart(ticker: string, range: ChartRange): Promise<ChartData | null> {
  return storedRange(range) ? storedChart(ticker, range) : getChartWithFallback(ticker, range);
}

/** A stock's candles for the pop-up: the store for its ranges (null for a closes-only series), Yahoo for "All". */
export async function popupOhlc(ticker: string, range: ChartRange): Promise<OhlcData | null> {
  return storedRange(range) ? storedOhlc(ticker, range) : getOhlcChart(ticker, range);
}

/** An index's line for the pop-up and the comparison charts: the store for its ranges, Yahoo for "All". */
export async function popupSymbolChart(symbol: string, range: ChartRange): Promise<ChartData | null> {
  return storedRange(range) ? storedChart(symbol, range) : getSymbolChart(symbol, range);
}
