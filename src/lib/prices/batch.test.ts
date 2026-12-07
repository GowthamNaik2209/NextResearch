import { test } from "node:test";
import assert from "node:assert/strict";
import { asLoaded, batchReader, gatedChunks, settledBatch, startBatch, type BatchDeps, type ChunkRows, type HeldWindow } from "./batch";
import type { ChartData } from "@/lib/live/yahoo";
import { createReadGate, ReadTimedOut } from "./read-gate";
import { storedChartFrom, type Loaded } from "./shape";

const DAY = 86_400_000;
// Thu 3 Dec 2026, mid-session; the last close Wed 2 Dec.
const NOW = Date.parse("2026-12-03T09:18:00Z");

// A series' weekday closes over the last ~2 months up to 2 Dec, as a chunk query returns them from `fromDay` on.
function series(seed: number, fromDay: string, source = "X.NS") {
  const days: string[] = [];
  const closes: number[] = [];
  for (let d = Date.parse("2026-10-01T00:00:00Z"); d <= Date.parse("2026-12-02T00:00:00Z"); d += DAY) {
    const t = new Date(d).toISOString().slice(0, 10);
    const wd = new Date(d).getUTCDay();
    if (wd === 0 || wd === 6 || t < fromDay) continue;
    days.push(t);
    closes.push(100 + seed + (days.length % 5));
  }
  return { source, exchange: "NSE", lastDay: "2026-12-02", days, closes };
}

// Memory, a chunk reader and a failure log, all in the test's hands. `rows` 56 at 1M (28 trading
// days) makes chunks of two series.
function deps(readChunk: BatchDeps["readChunk"], held = new Map<string, Loaded>()) {
  const failed: string[][] = [];
  const holds = new Map<string, HeldWindow>();
  const d: BatchDeps = {
    held: (key) => held.get(key) ?? null,
    hold: (key, _days, w) => void holds.set(key, w),
    readChunk,
    failed: (keys) => void failed.push(keys),
    rows: 56,
    maxKeys: 200,
    now: () => NOW,
  };
  return { d, failed, holds };
}

test("chunks are cut from the sorted keys, read one at a time, and charted as storedChart would", async () => {
  const calls: string[][] = [];
  let inFlight = 0;
  let most = 0;
  const { d, holds } = deps(async (keys, fromDay) => {
    calls.push(keys);
    most = Math.max(most, ++inFlight);
    await new Promise((r) => setTimeout(r, 5));
    inFlight--;
    return Object.fromEntries(keys.filter((k) => k !== "NOSERIES").map((k, i) => [k, series(i, fromDay)])) as ChunkRows;
  });
  const h = startBatch(["E", "A", "NOSERIES", "C", "B", "A"], "1M", d);
  await h.done;
  assert.deepEqual(calls, [["A", "B"], ["C", "E"], ["NOSERIES"]]);
  assert.equal(most, 1);
  assert.deepEqual([...h.charts.keys()].sort(), ["A", "B", "C", "E"]);
  // Settled without a chart: the caller reads it on its own.
  assert.equal(h.settled.has("NOSERIES"), true);
  // The chart is the single-stock one for the held window.
  assert.deepEqual(h.charts.get("C"), storedChartFrom("C", "1M", asLoaded(holds.get("C")!)));
  assert.equal(h.charts.get("C")!.points.at(-1)!.t, "2026-12-02");
});

test("keys held in memory are not read again; a chunk read only for the keys still missing", async () => {
  const calls: string[][] = [];
  const whole = asLoaded({ source: "X.NS", exchange: "NSE", points: series(3, "2026-10-01").days.map((t, i) => ({ t, c: series(3, "2026-10-01").closes[i] })) });
  const { d } = deps(
    async (keys, fromDay) => (calls.push(keys), Object.fromEntries(keys.map((k) => [k, series(1, fromDay)]))),
    new Map([
      ["A", whole],
      ["B", whole],
      ["C", whole],
    ]),
  );
  const h = startBatch(["A", "B", "C", "D"], "1M", d);
  await h.done;
  // A+B were held (no read); C+D is read whole (the same chunk every call, for the shared cache).
  assert.deepEqual(calls, [["C", "D"]]);
  assert.deepEqual(h.charts.get("A"), storedChartFrom("A", "1M", whole));
  assert.equal(h.charts.size, 4);
});

test("a chunk past its deadline gives up only its own stocks and doesn't pause the store", async () => {
  const gate = createReadGate({ atOnce: 2, timeoutMs: 1000, pauseMs: 60_000, holdMaxMs: 5000 });
  let release!: () => void;
  const stuck = new Promise<void>((r) => (release = r));
  const query = async (keys: string[], fromDay: string): Promise<ChunkRows> => {
    if (keys.includes("C")) await stuck; // the slow chunk
    return Object.fromEntries(keys.map((k, i) => [k, series(i, fromDay)]));
  };
  const { d, failed } = deps(gatedChunks(gate, query, 30));
  const h = startBatch(["A", "B", "C", "D", "E", "F"], "1M", d);
  await h.done;
  assert.equal(gate.paused(), false);
  assert.deepEqual([...h.charts.keys()].sort(), ["A", "B", "E", "F"]);
  assert.deepEqual(failed, [["C", "D"]]);
  assert.equal(h.settled.has("C") && h.settled.has("D"), true);
  // Every other store read goes on as normal.
  assert.equal(await gate.run(async () => 1), 1);
  release();
});

test("the chart map fills as each chunk lands, before the batch is done", async () => {
  let second!: () => void;
  const gateOnSecond = new Promise<void>((r) => (second = r));
  const { d } = deps(async (keys, fromDay) => {
    if (keys[0] === "C") await gateOnSecond;
    return Object.fromEntries(keys.map((k, i) => [k, series(i, fromDay)]));
  });
  const h = startBatch(["A", "B", "C", "D"], "1M", d);
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual([...h.charts.keys()].sort(), ["A", "B"]);
  assert.equal(h.settled.has("C"), false);
  second();
  await h.done;
  assert.equal(h.charts.size, 4);
});

test("a series whose window may have cut its range, or a stale one, is left to the caller", async () => {
  const { d } = deps(async (keys, fromDay) => ({
    // Bars stop on 10 Nov though the series says 2 Dec: the window can't be trusted for it.
    CUT: { ...series(0, fromDay), days: series(0, fromDay).days.filter((t) => t <= "2026-11-10") },
    STALE: { ...series(0, fromDay), lastDay: "2026-11-20" },
    OK: series(0, fromDay),
    ...Object.fromEntries(keys.filter((k) => !["CUT", "STALE", "OK"].includes(k)).map((k) => [k, series(0, fromDay)])),
  }));
  const h = startBatch(["CUT", "OK", "STALE"], "1M", d);
  await h.done;
  assert.deepEqual([...h.charts.keys()], ["OK"]);
  assert.equal(h.settled.size, 3);
  // "All" isn't served: everything settles at once, nothing read.
  const all = startBatch(["OK"], "MAX", d);
  await all.done;
  assert.equal(all.charts.size, 0);
  assert.equal(all.settled.has("OK"), true);
});

test("a failed chunk read is reported and settled (the batch never rejects)", async () => {
  const { d, failed } = deps(async () => {
    throw new ReadTimedOut(1);
  });
  const h = startBatch(["A", "B"], "1M", d);
  await h.done;
  assert.equal(h.charts.size, 0);
  assert.deepEqual(failed, [["A", "B"]]);
  assert.equal(h.settled.size, 2);
});

test("each key can be waited for on its own: it settles when its chunk lands", async () => {
  let second!: () => void;
  const secondChunk = new Promise<void>((r) => (second = r));
  const { d } = deps(async (keys, fromDay) => {
    if (keys[0] === "C") await secondChunk;
    return Object.fromEntries(keys.map((k, i) => [k, series(i, fromDay)]));
  });
  const h = startBatch(["A", "B", "C", "D"], "1M", d);
  await h.whenSettled("A");
  assert.equal(h.charts.has("A"), true);
  let dSettled = false;
  void h.whenSettled("D").then(() => (dSettled = true));
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(dSettled, false, "D's chunk hasn't landed");
  second();
  await h.whenSettled("D");
  assert.equal(h.charts.has("D"), true);
  // A key the batch wasn't asked for settles at once (its caller reads it another way).
  await h.whenSettled("NOT-ASKED");
  // So does every key of a batch with nothing to read.
  await settledBatch(["X"]).whenSettled("X");
});

test("batchReader reads the asks of one moment as one batch, only the stocks asked for", async () => {
  const batches: string[][] = [];
  const singles: string[] = [];
  const chart = (c: number): ChartData => ({ range: "1M", points: [{ t: "2026-12-02", c }], source: "yahoo", exchange: "NSE" });
  const read = batchReader(
    (keys) => {
      batches.push([...keys].sort());
      // NOSERIES: no stored chart, left to the single-stock read.
      return { ...settledBatch(keys), charts: new Map(keys.filter((k) => k !== "NOSERIES").map((k) => [k, chart(k.length)])) };
    },
    async (key) => (singles.push(key), chart(-1)),
    { waitMs: 5 },
  );
  const first = await Promise.all(["B", "A", "NOSERIES"].map(read));
  assert.deepEqual(batches, [["A", "B", "NOSERIES"]]);
  assert.deepEqual(first.map((c) => c?.points[0].c), [1, 1, -1]);
  assert.deepEqual(singles, ["NOSERIES"]);
  // A later ask starts its own batch with just its stock.
  await read("C");
  assert.deepEqual(batches, [["A", "B", "NOSERIES"], ["C"]]);
});

test("batchReader: a stock whose chunk failed is read the single-stock way", async () => {
  const { d } = deps(async () => {
    throw new ReadTimedOut(1);
  });
  const singles: string[] = [];
  const read = batchReader((keys) => startBatch(keys, "1M", d), async (key) => (singles.push(key), null), { waitMs: 1 });
  assert.equal(await read("A"), null);
  assert.deepEqual(singles, ["A"]);
});
