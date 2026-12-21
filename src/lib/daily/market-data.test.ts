import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GLOBAL_SYMBOLS, lastCompleted, moveBetween, parseIndiaVix } from "./global";
import { isNewHigh, isNewLow, tape, volumeMultiple, type Bar } from "./tape";

const bar = (day: string, close: number, o: Partial<Bar> = {}): Bar => ({ day, close, high: close, low: close, volume: 1_000_000, ...o });
// Unique ascending day labels for n bars before 2026-12-07.
const prior = (n: number, f: (i: number) => Partial<Bar> & { close: number }): Bar[] =>
  Array.from({ length: n }, (_, i) => bar(`2026-${String(1 + Math.floor(i / 28)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`, f(i).close, f(i)));

test("lastCompleted: US symbol skips the session dated on the build day, Brent does not", () => {
  const pts = [{ t: "2026-12-03", c: 100 }, { t: "2026-12-04", c: 110 }, { t: "2026-12-07", c: 120 }];
  assert.deepEqual(lastCompleted(pts, "2026-12-07", true), { day: "2026-12-04", close: 110, prev: 100 });
  assert.deepEqual(lastCompleted(pts, "2026-12-07", false), { day: "2026-12-07", close: 120, prev: 110 });
  assert.equal(lastCompleted([{ t: "2026-12-04", c: 1 }], "2026-12-07", false), null);
});

test("GLOBAL_SYMBOLS marks the US rows", () => {
  assert.deepEqual(GLOBAL_SYMBOLS.filter((s) => s.us).map((s) => s.symbol), ["^TNX", "^GSPC", "^IXIC"]);
});

test("isNewHigh needs 200 prior bars and a close above the highest high", () => {
  const p250 = prior(250, (i) => ({ close: 900, high: i === 100 ? 952.5 : 910 }));
  assert.equal(isNewHigh(963.05, p250), true);
  assert.equal(isNewHigh(952.5, p250), false);
  assert.equal(isNewHigh(963.05, p250.slice(0, 150)), false);
  assert.equal(isNewHigh(963.05, p250.slice(0, 200)), true);
});

test("isNewLow mirrors isNewHigh", () => {
  const p = prior(250, (i) => ({ close: 900, low: i === 5 ? 850 : 880 }));
  assert.equal(isNewLow(849, p), true);
  assert.equal(isNewLow(850, p), false);
  assert.equal(isNewLow(849, p.slice(0, 150)), false);
});

test("volumeMultiple needs 15 of the previous 20", () => {
  assert.equal(volumeMultiple(3_000_000, Array(20).fill(1_000_000)), 3);
  assert.equal(volumeMultiple(3_000_000, Array(10).fill(1_000_000)), null);
  assert.equal(volumeMultiple(3_000_000, [...Array(15).fill(1_000_000), ...Array(5).fill(null)]), 3);
  assert.equal(volumeMultiple(3_000_000, [...Array(14).fill(1_000_000), ...Array(6).fill(null)]), null);
});

test("parseIndiaVix reads the close and the previous close from NSE's file", () => {
  const csv = readFileSync(join(__dirname, "__fixtures__", "ind_close_all.csv"), "utf8");
  assert.deepEqual(parseIndiaVix(csv), { close: 15.06, prev: 15.31 });
  assert.equal(parseIndiaVix(csv.replace("India VIX", "INDIA vix"))?.close, 15.06);
  assert.equal(parseIndiaVix("Index Name,Closing Index Value,Points Change\nNifty 50,1,1\n"), null);
  // The file is dated 04-12-2026: it is that day's VIX, not a later day's.
  assert.equal(parseIndiaVix(csv, "2026-12-04")?.close, 15.06);
  assert.equal(parseIndiaVix(csv, "2026-12-06"), null);
});

test("tape: highs grouped by home industry, spikes with round trips, top movers", () => {
  const flat = (n: number, close: number, volume = 1_000_000) => prior(n, () => ({ close, volume }));
  const day = "2026-12-07";
  const bars = new Map<string, Bar[]>([
    ["AAA", [...flat(250, 100), bar(day, 120, { volume: 4_000_000 })]],
    ["BBB", [...flat(250, 100), bar(day, 105, { volume: 3_500_000 })]],
    ["CCC", [...flat(250, 100), bar(day, 80)]],
    ["DDD", [...flat(100, 100), bar(day, 150)]],
    ["EEE", [...flat(250, 100)]],
  ]);
  const homes: Record<string, string> = { AAA: "banks", BBB: "banks", CCC: "it" };
  const deals = [
    { symbol: "BBB", clientName: "X", side: "BUY" as const, day },
    { symbol: "BBB", clientName: "X", side: "SELL" as const, day },
    { symbol: "AAA", clientName: "Y", side: "BUY" as const, day },
  ];
  const t = tape(bars, day, deals, (x) => homes[x] ?? null);
  assert.deepEqual(t.highs, [{ sectorSlug: "banks", count: 2, tickers: ["AAA", "BBB"] }]);
  assert.deepEqual(t.lows, [{ sectorSlug: "it", count: 1, tickers: ["CCC"] }]);
  assert.deepEqual(t.spikes.map((s) => [s.ticker, s.roundTrip]), [["AAA", false], ["BBB", true]]);
  assert.equal(t.gainers[0].ticker, "DDD");
  assert.equal(t.gainers[0].pct, 50);
  assert.equal(t.fallers[0].ticker, "CCC");
  assert.ok(!t.gainers.some((g) => g.ticker === "EEE"), "no bar on the day, left out");
});

test("moveBetween: identical closes (a repeated stale bar) or bad numbers are missing (null), never a flat 0", () => {
  assert.equal(moveBetween(100, 100), null);
  assert.equal(moveBetween(4.25, 4.25, true), null);
  assert.equal(moveBetween(100, 0), null);
  assert.equal(moveBetween(100, NaN), null);
  assert.ok(Math.abs(moveBetween(101, 100)! - 1) < 1e-9);
  assert.ok(Math.abs(moveBetween(4.3, 4.25, true)! - 0.05) < 1e-9);
  // The VIX file's change of 0 points leaves prev == close: also missing.
  const v = parseIndiaVix("Index Name,Closing Index Value,Points Change\nIndia VIX,15.06,0\n")!;
  assert.equal(moveBetween(v.close, v.prev), null);
});
