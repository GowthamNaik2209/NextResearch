import { test } from "node:test";
import assert from "node:assert/strict";
import { nextChunkBudget, runChunkLoop } from "./top-up-loop";
import type { PriceChunkResult } from "./refresh";

const O = { totalMs: 230_000, chunkMs: 75_000, minChunkMs: 15_000 };
const progress = (whole: number, toppedUp: number): PriceChunkResult => ({ status: "progress", day: "2026-12-07", done: 1, total: 2, failed: [], whole, toppedUp });

test("nextChunkBudget: a full chunk while time allows, the rest of the time after, none below the minimum", () => {
  assert.equal(nextChunkBudget(0, O), 75_000);
  assert.equal(nextChunkBudget(150_000, O), 75_000);
  assert.equal(nextChunkBudget(200_000, O), 30_000);
  assert.equal(nextChunkBudget(216_000, O), 0);
  assert.equal(nextChunkBudget(300_000, O), 0);
});

test("runChunkLoop runs chunks until the day is finished, summing the counts", async () => {
  let clock = 0;
  const results: PriceChunkResult[] = [progress(1, 10), progress(0, 20), { status: "finished", day: "2026-12-07", done: 2, total: 2, failed: [], whole: 2, toppedUp: 5 }];
  const budgets: number[] = [];
  let after = 0;
  const r = await runChunkLoop(
    async (b) => {
      budgets.push(b);
      clock += b;
      return results.shift()!;
    },
    { ...O, startedAt: 0, now: () => clock, afterChunk: () => after++ },
  );
  assert.deepEqual(budgets, [75_000, 75_000, 75_000]);
  assert.equal(r.status, "finished");
  assert.equal(r.chunks, 3);
  assert.equal(after, 3);
  assert.ok("whole" in r && r.whole === 3 && r.toppedUp === 35);
});

test("runChunkLoop stops when time runs out, on busy and on stopped", async () => {
  let clock = 0;
  const out = await runChunkLoop(
    async (b) => {
      clock += b;
      return progress(0, 1);
    },
    { ...O, startedAt: 0, now: () => clock },
  );
  // 75 + 75 + 75 = 225 s, then 5 s left: below the minimum.
  assert.equal(out.chunks, 3);
  assert.equal(out.status, "progress");

  const busy = await runChunkLoop(async () => ({ status: "busy", day: "2026-12-07" }), { ...O, startedAt: 0, now: () => 0 });
  assert.deepEqual(busy, { status: "busy", day: "2026-12-07", chunks: 1 });

  const stopped = await runChunkLoop(async (): Promise<PriceChunkResult> => ({ status: "stopped", day: "2026-12-07", done: 1, total: 2, failed: [], whole: 0, toppedUp: 0 }), { ...O, startedAt: 0, now: () => 0 });
  assert.equal(stopped.chunks, 1);
  assert.equal(stopped.status, "stopped");
});

test("runChunkLoop always runs one chunk, even when the call starts late", async () => {
  const budgets: number[] = [];
  const r = await runChunkLoop(
    async (b) => {
      budgets.push(b);
      return { status: "up-to-date", day: "2026-12-07" };
    },
    { ...O, startedAt: 0, now: () => 229_000 },
  );
  assert.deepEqual(budgets, [15_000]);
  assert.equal(r.status, "up-to-date");
});
