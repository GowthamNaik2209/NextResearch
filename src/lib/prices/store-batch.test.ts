// The batched store read against the single-stock one, on real series (DATABASE_URL, .env;
// read-only): every chart startStoredChartsBatch lands is the one storedChart answers.
import "dotenv/config";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { prisma } from "@/lib/prisma";
import type { ChartData, ChartRange } from "@/lib/live/yahoo";
import { priceStorePaused, startStoredChartsBatch, storedChart } from "./store";

/** All of a batch's charts, once it is done (as backtestBasket reads them when in time). */
async function storedChartsBatch(keys: string[], range: ChartRange): Promise<Map<string, ChartData>> {
  const h = startStoredChartsBatch(keys, range);
  await h.done;
  return h.charts;
}

// Large caps, a Screener closes-only series (TECHERA), the Nifty 50 benchmark, a history cut by
// HISTORY_FROM (TMPV), an unadjusted demerger (STLTECH), a smallcap, a 2025 listing (GROWW; and
// TECHERA, 2024: daily bars on 5Y), and a key with no series.
const KEYS = ["RELIANCE", "TCS", "HDFCBANK", "INFY", "LT", "TECHERA", "^NSEI", "TMPV", "STLTECH", "GRAPHITE", "GROWW", "NO-SUCH-SERIES"];

after(() => prisma.$disconnect());

const RANGES: ChartRange[] = ["1M", "1Y", "5Y"];

test("a batch read answers what storedChart does, key by key (1M, 1Y, 5Y)", async () => {
  if (!process.env.DATABASE_URL) throw new Error("This test reads the price store: set DATABASE_URL (see .env.example)");
  // Every range's batch first, while nothing is held in memory (each reads its range's window from
  // the database), then each key on its own (its whole series), then the batches again (now
  // answering from the whole series held in memory).
  const cold = new Map<ChartRange, Map<string, ChartData>>();
  for (const range of RANGES) cold.set(range, await storedChartsBatch(KEYS, range));
  for (const range of RANGES) {
    const single = new Map<string, ChartData | null>();
    for (const key of KEYS) single.set(key, await storedChart(key, range));
    const warm = await storedChartsBatch(KEYS, range);
    // A read slower than the gate's deadline (a slow link) answers null and pauses the store: that
    // says nothing about the batch, so say so rather than show a diff.
    assert.equal(priceStorePaused(), false, "a store read timed out (slow link to the database); run again");
    for (const key of KEYS) {
      assert.deepEqual(cold.get(range)!.get(key) ?? null, single.get(key), `${key} ${range} (batch read)`);
      assert.deepEqual(warm.get(key) ?? null, single.get(key), `${key} ${range} (held in memory)`);
    }
    // Not vacuous: the store serves most of them, the Screener series as Screener's.
    assert.ok(cold.get(range)!.size >= 8, `${range}: ${cold.get(range)!.size} of ${KEYS.length} served`);
    assert.equal(cold.get(range)!.get("TECHERA")?.source, "screener", range);
    assert.equal(cold.get(range)!.has("NO-SUCH-SERIES"), false, range);
  }
});
