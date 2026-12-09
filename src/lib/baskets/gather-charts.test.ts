import { test } from "node:test";
import assert from "node:assert/strict";
import type { ChartData } from "@/lib/live/yahoo";
import type { BatchHandle } from "@/lib/prices/batch";
import { runBacktest, slackDaysFor } from "./backtest";
import { StoreUnreadable } from "@/lib/prices/store";
import { BATCH_MIN_STOCKS, gatherCharts, readsInBatch } from "./run";

const chart = (c0: number): ChartData => ({
  range: "1M",
  source: "yahoo",
  exchange: "NSE",
  points: [
    { t: "2026-11-30", c: c0 },
    { t: "2026-12-01", c: c0 + 1 },
    { t: "2026-12-02", c: c0 + 2 },
  ],
});
const never = new Promise<void>(() => {});

test("a batch only partly landed at the deadline: its charts are held, the rest still loading, no single reads behind it", async () => {
  // A and B landed; C's chunk is done with no stored chart (so it's fetched on its own); D and E's chunk is still reading.
  const batch: BatchHandle = { charts: new Map([["A", chart(100)], ["B", chart(200)]]), settled: new Set(["A", "B", "C"]), done: never };
  const asked: string[] = [];
  const { charts, pending } = await gatherCharts(["A", "B", "C", "D", "E"], Date.now() + 40, batch, async (t) => (asked.push(t), chart(300)));
  assert.deepEqual(asked, ["C"]);
  assert.deepEqual(
    charts.map((c) => c?.points[0].c ?? null),
    [100, 200, 300, null, null],
  );
  assert.deepEqual(pending, ["D", "E"]);
  // The backtest has a line to draw (the route answers it, briefly cached, and the page asks again)
  // rather than an empty one (a 502).
  const r = runBacktest(
    ["A", "B", "C", "D", "E"].map((ticker, i) => ({ ticker, weight: 1, points: charts[i]?.points ?? null })),
    slackDaysFor("1M"),
  );
  assert.ok(r.points.length > 0);
  assert.deepEqual(r.excluded.map((e) => e.ticker).sort(), ["D", "E"]);
});

test("a batch done in time: its charts, then single reads for what it had none of, under the same deadline", async () => {
  const batch: BatchHandle = { charts: new Map([["A", chart(100)]]), settled: new Set(["A", "B", "C"]), done: Promise.resolve() };
  const { charts, pending } = await gatherCharts(["A", "B", "C"], Date.now() + 40, batch, (t) => (t === "B" ? Promise.resolve(chart(5)) : new Promise<null>(() => {})));
  assert.deepEqual(
    charts.map((c) => c?.points[0].c ?? null),
    [100, 5, null],
  );
  // C's own fetch was still running at the deadline.
  assert.deepEqual(pending, ["C"]);
});

test("only a basket over 75 stocks reads in a batch; every saved basket and smaller industry reads stock by stock", () => {
  assert.equal(BATCH_MIN_STOCKS, 75);
  assert.equal(readsInBatch(50), false); // the Nifty 50
  assert.equal(readsInBatch(75), false); // the largest saved basket
  assert.equal(readsInBatch(76), true);
  assert.equal(readsInBatch(500), true);
});

test("no batch: each stock is read on its own, as before, under the deadline", async () => {
  const asked: string[] = [];
  const { charts, pending } = await gatherCharts(["A", "B", "C"], Date.now() + 40, null, (t) => (asked.push(t), t === "C" ? new Promise<null>(() => {}) : Promise.resolve(chart(t === "A" ? 1 : 2))));
  assert.deepEqual(asked.sort(), ["A", "B", "C"]);
  assert.deepEqual(
    charts.map((c) => c?.points[0].c ?? null),
    [1, 2, null],
  );
  assert.deepEqual(pending, ["C"]);
});

test("a store read that throws counts as still loading, not as a stock with no prices", async () => {
  // A: charted; B: the store couldn't be read just now (kept 10 s, asked again); C: no series (no prices, kept).
  const single = (t: string) => (t === "A" ? Promise.resolve(chart(1)) : t === "B" ? Promise.reject(new StoreUnreadable(t)) : Promise.resolve(null));
  const one = await gatherCharts(["A", "B", "C"], Date.now() + 40, null, single);
  assert.deepEqual(one.charts.map((c) => c?.points[0].c ?? null), [1, null, null]);
  assert.deepEqual(one.pending, ["B"]);
  // The same through a batch that left B and C to the single reads.
  const batch: BatchHandle = { charts: new Map([["A", chart(1)]]), settled: new Set(["A", "B", "C"]), done: Promise.resolve() };
  const two = await gatherCharts(["A", "B", "C"], Date.now() + 40, batch, single);
  assert.deepEqual(two.pending, ["B"]);
});

test("a read that throws after the deadline is named once", async () => {
  let fail!: (e: unknown) => void;
  const late = new Promise<null>((_, reject) => (fail = reject));
  const { pending } = await gatherCharts(["A"], Date.now() + 20, null, () => late);
  assert.deepEqual(pending, ["A"]);
  fail(new StoreUnreadable("A"));
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(pending, ["A"]);
});
