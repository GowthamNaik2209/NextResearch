import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GLOBAL_SYMBOLS, carriesStrip, lastCompleted, moveBetween, nyDay, parseIndiaVix, refreshedStrip, usThrough } from "./global";
import { istDay } from "./dates";
import type { GlobalRow } from "./types";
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

test("usThrough: a US session counts from 4:15 pm in New York, winter and summer", () => {
  // Monday 28 Dec 2026, New York is UTC-5: 4:14 pm is 21:14 UTC.
  assert.equal(usThrough(new Date("2026-12-28T21:14:00Z")), "2026-12-27");
  assert.equal(usThrough(new Date("2026-12-28T21:15:00Z")), "2026-12-28");
  // 2:30 am IST on Tuesday is still Monday's finished session.
  assert.equal(usThrough(new Date("2026-12-28T23:50:00Z")), "2026-12-28");
  // Monday 6 Jul 2026, New York is UTC-4: 4:15 pm is 20:15 UTC.
  assert.equal(usThrough(new Date("2026-07-06T20:14:00Z")), "2026-07-05");
  assert.equal(usThrough(new Date("2026-07-06T20:15:00Z")), "2026-07-06");
});

test("nyDay: a US bar is the same day whether Yahoo stamps it at the open or at the last trade", () => {
  const atOpen = new Date("2026-12-28T14:30:00Z"); // 9:30 am New York
  const atClose = new Date("2026-12-28T21:00:00Z"); // 4:00 pm New York, 2:30 am on the 29th in IST
  assert.equal(nyDay(atOpen), "2026-12-28");
  assert.equal(nyDay(atClose), "2026-12-28");
  assert.equal(istDay(atClose.getTime()), "2026-12-29", "filed by IST day, the bar would look like tomorrow's and be left out");
  // The 2:50 am IST run right after the bell: Monday's close is shown under either stamp.
  const through = usThrough(new Date("2026-12-28T21:20:00Z"));
  for (const stamp of [atOpen, atClose]) {
    const points = [{ t: "2026-12-24", c: 100 }, { t: nyDay(stamp), c: 101 }];
    assert.deepEqual(lastCompleted(points, through, false), { day: "2026-12-28", close: 101, prev: 100 });
  }
  // Summer time: 4:00 pm New York is 20:00 UTC.
  assert.equal(nyDay(new Date("2026-07-06T20:00:00Z")), "2026-07-06");
  assert.equal(nyDay(new Date("2026-07-07T03:59:00Z")), "2026-07-06");
});

test("lastCompleted with usThrough: the session still trading is skipped, the finished one is shown", () => {
  const pts = [{ t: "2026-12-24", c: 100 }, { t: "2026-12-28", c: 110 }, { t: "2026-12-29", c: 111 }];
  // 11:20 pm IST on Tuesday 29 Dec: Tuesday's US session is open, so Monday's close stands.
  assert.deepEqual(lastCompleted(pts, usThrough(new Date("2026-12-29T17:50:00Z")), false), { day: "2026-12-28", close: 110, prev: 100 });
  // 3:20 am IST on Wednesday: Tuesday's session has closed.
  assert.deepEqual(lastCompleted(pts, usThrough(new Date("2026-12-29T21:50:00Z")), false), { day: "2026-12-29", close: 111, prev: 110 });
});

test("refreshedStrip: new readings replace stored rows, a failed one keeps the stored row, no change is null", () => {
  const row = (key: string, value: number | null, change: number | null = 1, day: string | null = "2026-12-28"): GlobalRow => ({ key, label: key, value, change, day, unit: "" });
  const stored = [row("brent", 80), row("sp500", 6000), row("repo", 5.25, null, null)];
  // Same readings: nothing to write.
  assert.equal(refreshedStrip(stored, [row("brent", 80), row("sp500", 6000), row("repo", 5.25, null, null)]), null);
  // Yahoo answered for nothing: nothing to write, the stored strip stays.
  assert.equal(refreshedStrip(stored, [row("brent", null, null, null), row("sp500", null, null, null), row("repo", 5.25, null, null)]), null);
  // One new reading, one failure: the new one is taken and the failed row keeps what was stored.
  assert.deepEqual(refreshedStrip(stored, [row("brent", 81, 1.25, "2026-12-29"), row("sp500", null, null, null), row("repo", 5.25, null, null)]), [
    row("brent", 81, 1.25, "2026-12-29"),
    row("sp500", 6000),
    row("repo", 5.25, null, null),
  ]);
  // Yahoo repeats the stored figure as a newer bar with no move: the stored reading, with its move and day, stays.
  assert.equal(refreshedStrip(stored, [row("brent", 80), row("sp500", 6000, null, "2026-12-29"), row("repo", 5.25, null, null)]), null);
  assert.deepEqual(refreshedStrip(stored, [row("brent", 81, 1.25, "2026-12-29"), row("sp500", 6000, null, "2026-12-29"), row("repo", 5.25, null, null)])?.[1], row("sp500", 6000));
  // An edition built without a strip gets one.
  assert.deepEqual(refreshedStrip([], [row("brent", 81), row("repo", 5.25, null, null)]), [row("brent", 81), row("repo", 5.25, null, null)]);
});

test("carriesStrip: a market day's edition has the strip, a closed day's does not", () => {
  assert.equal(carriesStrip(true, undefined), true, "a market day whose build could not read Yahoo still gets its strip later");
  assert.equal(carriesStrip(false, undefined), false);
  assert.equal(carriesStrip(false, []), false);
  assert.equal(carriesStrip(false, [{ key: "brent", label: "Brent crude", value: 80, change: 1, day: "2026-12-28", unit: "$/bbl" }]), true);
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
