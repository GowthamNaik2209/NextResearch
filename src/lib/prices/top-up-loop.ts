// The top-up cron's loop over chunks (src/app/api/prices/refresh): one call runs chunk after chunk
// of the day's top-up (./refresh.ts runPriceChunk) until the day is done or the call's time is up.
// Short chunks give the lease back and recount between them, and let the route expire the store's
// shared cache after each one, so a call cut off at the function's limit loses at most one chunk.
// Pure apart from the chunk it is given, so the budget arithmetic is tested on its own.
import type { PriceChunkResult } from "./refresh";

export type ChunkLoopOptions = {
  /** No chunk starts after this long from `startedAt` (a series already started still finishes). */
  totalMs: number;
  /** Each chunk's budget. */
  chunkMs: number;
  /** A chunk with less than this left isn't worth starting (a read of every series comes first). */
  minChunkMs: number;
  startedAt: number;
  now?: () => number;
  /** After each chunk (the route expires the store's cache here). */
  afterChunk?: (r: PriceChunkResult) => void;
};

/** The next chunk's budget after `elapsedMs` of the call, or 0 when there is no time for one. */
export function nextChunkBudget(elapsedMs: number, o: Pick<ChunkLoopOptions, "totalMs" | "chunkMs" | "minChunkMs">): number {
  const left = o.totalMs - elapsedMs;
  return left < o.minChunkMs ? 0 : Math.min(o.chunkMs, left);
}

export type ChunkLoopResult = PriceChunkResult & { chunks: number };

/**
 * Runs chunks while each ends with work left ("progress") and time remains. The day done
 * ("finished", "up-to-date"), another instance holding the lease ("busy") or Yahoo refusing us
 * ("stopped") ends the loop. Series counts are summed over the chunks.
 */
export async function runChunkLoop(run: (budgetMs: number) => Promise<PriceChunkResult>, o: ChunkLoopOptions): Promise<ChunkLoopResult> {
  const now = o.now ?? Date.now;
  let chunks = 0;
  let whole = 0;
  let toppedUp = 0;
  let last: PriceChunkResult | null = null;
  for (;;) {
    const budget = nextChunkBudget(now() - o.startedAt, o);
    // Always one chunk, however late the call started.
    if (!budget && last) break;
    const r = await run(budget || o.minChunkMs);
    chunks++;
    if ("whole" in r) {
      whole += r.whole;
      toppedUp += r.toppedUp;
    }
    o.afterChunk?.(r);
    last = r;
    if (r.status !== "progress") break;
  }
  const end = last!;
  return "whole" in end ? { ...end, whole, toppedUp, chunks } : { ...end, chunks };
}
