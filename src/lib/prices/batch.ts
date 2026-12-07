// Reading many series' charts at once (./store.ts startStoredChartsBatch wires it to the database,
// the shared cache and memory): a basket of hundreds of stocks in a few queries instead of two per
// stock. The I/O comes in as functions, so the order of reads, the per-chunk deadline and what is
// left to the caller are unit-tested.
import type { ChartData, ChartRange, Exchange } from "@/lib/live/yahoo";
import { MAX_QUOTE_AGE_DAYS } from "@/lib/live/freshness";
import type { createReadGate } from "./read-gate";
import { batchWindowDays, storedChartFrom, windowCovers, type Loaded } from "./shape";

const DAY = 86_400_000;

/** One series as a batched read returns it: its closes from the window's first day on, in day order. */
export type ChunkSeries = { source: string; exchange: string; lastDay: string | null; days: string[]; closes: number[] };
/** A chunk's series by key (a key with no series is absent). Plain JSON, so the shared cache can keep it. */
export type ChunkRows = Record<string, ChunkSeries>;
/** A window held in memory: closes only. */
export type HeldWindow = { source: string; exchange: Exchange; points: { t: string; c: number }[] };

export const asLoaded = (w: HeldWindow): Loaded => ({ source: w.source, exchange: w.exchange, bars: w.points.map((p) => ({ t: p.t, o: null, h: null, l: null, c: p.c, v: null })) });

export type BatchDeps = {
  /** What memory holds for a key: its whole series (as storedChart reads it), or a window an earlier batch read. */
  held: (key: string, days: number) => Loaded | null;
  hold: (key: string, days: number, w: HeldWindow) => void;
  /** One chunk's series from `fromDay` (YYYY-MM-DD) on. */
  readChunk: (keys: string[], fromDay: string) => Promise<ChunkRows>;
  /** A chunk that failed (or missed its deadline): its stocks are left to the caller. */
  failed: (keys: string[], e: unknown) => void;
  /** About how many bar rows one chunk asks for, and at most how many series. */
  rows: number;
  maxKeys: number;
  now?: () => number;
};

export type BatchHandle = {
  /** Charts so far, filled as each chunk lands. */
  charts: Map<string, ChartData>;
  /** Keys the batch is done with: charted, or left to the caller (no stored chart, a failed chunk). */
  settled: Set<string>;
  /** Settles (never rejects) when every key is settled. */
  done: Promise<void>;
};

/** A batch whose keys can be waited for one at a time (batchReader): each settles as its chunk lands. */
export type WatchedBatch = BatchHandle & {
  /** Settles (never rejects) once `key` is settled; at once for a key the batch wasn't asked for. */
  whenSettled: (key: string) => Promise<void>;
};

/** A batch with nothing to read: every key settled, none charted (the caller reads each its own way). */
export const settledBatch = (keys: string[]): WatchedBatch => ({ charts: new Map(), settled: new Set(keys), done: Promise.resolve(), whenSettled: () => Promise.resolve() });

/** Series per chunk: about `rows` bar rows for a window of `days` (trading days ≈ 5/7 of them). */
export const chunkSize = (days: number, rows: number, maxKeys: number) => Math.max(1, Math.min(maxKeys, Math.floor(rows / Math.ceil((days * 5) / 7))));

export function chunked<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/**
 * Starts reading `keys`' charts for `range`. Each chart is the one storedChart(key, range) answers;
 * a key it would answer null for is settled without a chart. The chunks are cut from the sorted
 * key list (the same chunks every call, so a shared cache keyed on them is reused) and read one
 * at a time, so the batch takes a single turn at the database gate. Keys already held in memory
 * answer from there; the rest are read from the range's window (shape.ts batchWindowDays) and held.
 */
export function startBatch(keys: string[], range: ChartRange, deps: BatchDeps): WatchedBatch {
  const sorted = [...new Set(keys)].sort();
  const days = batchWindowDays(range);
  if (days == null) return settledBatch(sorted);
  const charts = new Map<string, ChartData>();
  const settled = new Set<string>();
  const asked = new Set(sorted);
  const waiting = new Map<string, (() => void)[]>();
  const settle = (key: string) => {
    settled.add(key);
    for (const w of waiting.get(key) ?? []) w();
    waiting.delete(key);
  };
  const whenSettled = (key: string) =>
    settled.has(key) || !asked.has(key) ? Promise.resolve() : new Promise<void>((r) => waiting.set(key, [...(waiting.get(key) ?? []), r]));
  const put = (key: string, got: Loaded) => {
    const c = storedChartFrom(key, range, got);
    if (c) charts.set(key, c);
    settle(key);
  };
  const run = async () => {
    const now = (deps.now ?? Date.now)();
    // A whole day, so the chunks' shared-cache keys hold for the day.
    const fromDay = new Date(now - days * DAY).toISOString().slice(0, 10);
    const windowFrom = Date.parse(`${fromDay}T00:00:00Z`);
    for (const chunk of chunked(sorted, chunkSize(days, deps.rows, deps.maxKeys))) {
      const toRead = chunk.filter((key) => {
        const got = deps.held(key, days);
        if (got) put(key, got);
        return !got;
      });
      if (!toRead.length) continue;
      let rows: ChunkRows;
      try {
        rows = await deps.readChunk(chunk, fromDay);
      } catch (e) {
        deps.failed(toRead, e);
        for (const k of toRead) settle(k);
        continue;
      }
      for (const key of toRead) {
        const s = rows[key];
        const lastT = s?.days[s.days.length - 1];
        // Fresh as load() judges it, and the window holds the whole range (else it is read on its own).
        const fresh = !!s?.lastDay && now - Date.parse(`${s.lastDay}T00:00:00Z`) <= MAX_QUOTE_AGE_DAYS * DAY;
        if (!s || !fresh || !lastT || !windowCovers(range, days, windowFrom, lastT)) {
          settle(key);
          continue;
        }
        const w: HeldWindow = { source: s.source, exchange: s.exchange === "BSE" ? "BSE" : "NSE", points: s.days.map((t, i) => ({ t, c: s.closes[i] })) };
        deps.hold(key, days, w);
        put(key, asLoaded(w));
      }
    }
  };
  const done = run().catch((e: unknown) => {
    const rest = sorted.filter((k) => !settled.has(k));
    deps.failed(rest, e);
    for (const k of rest) settle(k);
  });
  return { charts, settled, done, whenSettled };
}

/**
 * A loader for many stocks' charts over one range that is asked stock by stock, each behind its own
 * cache (so only the misses ask): the asks that arrive within `waitMs` of each other are read as one
 * batch, and each stock's chart comes from it as its chunk lands. Only the stocks asked for are read,
 * so a few misses never read the whole list. A stock the batch has no chart for (no stored chart, a
 * failed chunk) is read by `single`.
 */
export function batchReader(
  start: (keys: string[]) => WatchedBatch,
  single: (key: string) => Promise<ChartData | null>,
  opts: { waitMs: number },
): (key: string) => Promise<ChartData | null> {
  let gathering: { keys: Set<string>; batch: Promise<WatchedBatch> } | null = null;
  return async (key) => {
    if (!gathering) {
      const keys = new Set<string>();
      const batch = new Promise<WatchedBatch>((resolve) =>
        setTimeout(() => {
          gathering = null;
          resolve(start([...keys]));
        }, opts.waitMs),
      );
      gathering = { keys, batch };
    }
    gathering.keys.add(key);
    const batch = await gathering.batch;
    await batch.whenSettled(key);
    return batch.charts.get(key) ?? single(key);
  };
}

/**
 * A chunk query through the store's gate with its own deadline. Missing it gives up on that chunk
 * only (its stocks are read one by one) and doesn't pause the store for every other reader: a big
 * read is slow for its size, not because the database is struggling.
 */
export function gatedChunks(gate: ReturnType<typeof createReadGate>, query: (keys: string[], fromDay: string) => Promise<ChunkRows>, timeoutMs: number) {
  return (keys: string[], fromDay: string) => gate.run(() => query(keys, fromDay), { timeoutMs, pause: false });
}
