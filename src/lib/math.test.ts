import { test } from "node:test";
import assert from "node:assert/strict";
import { MIN_CAGR_YEARS, TRADING_DAYS, annualVol, barReturns, cagrOf, median, sampleSd, sharpe, slope, sortino, upperMedian } from "./math";
import { seriesStats, volOf } from "./baskets/stats";
import { annualVol as projectionVol } from "./baskets/projection-basket";
import { realisedVol } from "./baskets/projection-risk";
import { histVol } from "./signals/indicators";
import { figures } from "./signals/engine";

const near = (a: number | null | undefined, b: number, eps = 1e-9) => assert.ok(a != null && Math.abs(a - b) < eps, `${a} vs ${b}`);
const day = (i: number) => new Date(Date.UTC(2025, 0, 1) + i * 86_400_000).toISOString().slice(0, 10);

test("median: the middle value, the mean of the two middle ones for an even count, null when empty", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5, "the true median, not the upper one (3)");
  assert.equal(median([100, 300]), 200);
  assert.equal(median([7]), 7);
  assert.equal(median([]), null);
  const xs = [5, 1, 4];
  median(xs);
  assert.deepEqual(xs, [5, 1, 4], "the list is not sorted in place");
});

test("upperMedian: the middle value, the higher middle one for an even count, null when empty", () => {
  assert.equal(upperMedian([3, 1, 2]), 2);
  assert.equal(upperMedian([4, 1, 3, 2]), 3);
  assert.equal(upperMedian([7]), 7);
  assert.equal(upperMedian([]), null);
});

test("cagrOf: yearly rate between two positive figures, null otherwise", () => {
  near(cagrOf(100, 121, 2), 0.1);
  near(cagrOf(100, 150, 4), (150 / 100) ** (1 / 4) - 1);
  assert.equal(cagrOf(-5, 20, 1), null);
  assert.equal(cagrOf(5, 0, 1), null);
  assert.equal(cagrOf(5, 10, 0), null);
  assert.equal(cagrOf(null, 10, 1), null);
});

test("sample standard deviation, volatility, beta, Sharpe and Sortino", () => {
  near(sampleSd([1, 2, 3, 4]), Math.sqrt(5 / 3));
  assert.equal(sampleSd([1]), null);
  const r = barReturns([100, 110, 99, 108.9]);
  near(r[0], 0.1);
  near(r[1], -0.1);
  near(annualVol(r, 252), sampleSd(r)! * Math.sqrt(252));
  near(slope([0.02, -0.04, 0.06], [0.01, -0.02, 0.03]), 2);
  assert.equal(slope([0.01, 0.02], [0.01, 0.01]), null, "a benchmark that never moves has no beta");
  // A flat line has no risk to measure against: no Sharpe or Sortino.
  assert.equal(sharpe([0, 0, 0], 252, 0.055), null);
  assert.equal(sortino([0, 0, 0], 252, 0.055), null);
  // Sortino counts only shortfalls below the target; never below it, none.
  assert.equal(sortino([0.01, 0.02, 0.03], 252, 0), null);
  const ex = [0.01, -0.02, 0.03].map((x) => x - 0.05 / 252);
  const down = Math.sqrt(ex.reduce((a, x) => a + Math.min(0, x) ** 2, 0) / 3);
  near(sortino([0.01, -0.02, 0.03], 252, 0.05), (ex.reduce((a, b) => a + b, 0) / 3 / down) * Math.sqrt(252));
});

test("one volatility: the stats grid, the basket projection, each stock's projection and the Signals indicator agree", () => {
  // A year of daily closes that swing.
  const pts = Array.from({ length: 300 }, (_, i) => ({ t: day(i), c: 100 * (1 + 0.2 * Math.sin(i / 3)) + i / 10 }));
  const year = pts.filter((p) => p.t > day(299 - 365) && p.t <= day(299));
  const grid = seriesStats(year)!.vol! / 100;
  near(volOf(year), grid);
  near(projectionVol(year), grid);
  near(realisedVol(pts, day(299)), grid);
  // The indicator over its own window: the same arithmetic on the same returns.
  const n = 60;
  const closes = pts.map((p) => p.c);
  near(histVol(closes, n)[closes.length - 1]! / 100, annualVol(barReturns(closes.slice(-n - 1)), TRADING_DAYS)!);
});

test("CAGR only over MIN_CAGR_YEARS: a short span shows the plain return (stats grid and Signals alike)", () => {
  // A stock listed four months ago, up 25%: no yearly rate (it would read about +95%), the plain +25%.
  const days = Array.from({ length: 85 }, (_, i) => day(i * 1.43 | 0));
  const values = days.map((_, i) => 100 * (1 + (0.25 * i) / (days.length - 1)));
  const f = figures(values, days, 0.055);
  assert.equal(f.cagr, null);
  near(f.ret!, 25);
  assert.equal(seriesStats(days.map((t, i) => ({ t, c: values[i] })))!.cagr, null);
  // Past the minimum, both give the yearly rate.
  const long = [day(0), day(800)];
  const yrs = 800 / 365.25;
  assert.ok(yrs >= MIN_CAGR_YEARS);
  near(figures([100, 150], long, 0.055).cagr!, ((1.5 ** (1 / yrs)) - 1) * 100);
  near(seriesStats([{ t: long[0], c: 100 }, { t: long[1], c: 150 }])!.cagr!, ((1.5 ** (1 / yrs)) - 1) * 100);
});
