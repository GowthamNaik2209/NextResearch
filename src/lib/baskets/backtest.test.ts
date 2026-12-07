import { test } from "node:test";
import assert from "node:assert/strict";
import { basketWeights, capOn, runBacktest } from "./backtest";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test("equal-weight buy and hold: value follows the average of relative prices", () => {
  const r = runBacktest(
    [
      { ticker: "A", weight: 1, points: [{ t: "2026-01-01", c: 100 }, { t: "2026-01-02", c: 200 }] },
      { ticker: "B", weight: 1, points: [{ t: "2026-01-01", c: 50 }, { t: "2026-01-02", c: 50 }] },
    ],
    10,
  );
  assert.deepEqual(r.points.map((p) => p.c), [100, 150]);
  const a = r.holdings.find((h) => h.ticker === "A")!;
  near(a.ret, 100);
  near(a.contribution, 50);
  near(a.endWeight, 2 / 3);
  near(r.holdings.reduce((n, h) => n + h.contribution, 0), 50);
});

test("weights are normalised and a missing bar carries the last close forward", () => {
  const r = runBacktest(
    [
      { ticker: "A", weight: 3, points: [{ t: "2026-01-01", c: 10 }, { t: "2026-01-03", c: 20 }] },
      { ticker: "B", weight: 1, points: [{ t: "2026-01-01", c: 10 }, { t: "2026-01-02", c: 5 }, { t: "2026-01-03", c: 5 }] },
    ],
    10,
  );
  assert.deepEqual(r.points.map((p) => p.t), ["2026-01-01", "2026-01-02", "2026-01-03"]);
  near(r.points[1].c, 100 * (0.75 * 1 + 0.25 * 0.5));
  near(r.points[2].c, 100 * (0.75 * 2 + 0.25 * 0.5));
});

test("a stock listed mid-period and one with no data are left out and reported", () => {
  const r = runBacktest(
    [
      { ticker: "A", weight: 1, points: [{ t: "2025-01-01", c: 10 }, { t: "2026-01-01", c: 11 }] },
      { ticker: "NEW", weight: 1, points: [{ t: "2025-09-01", c: 10 }, { t: "2026-01-01", c: 30 }] },
      { ticker: "GONE", weight: 1, points: null },
    ],
    10,
  );
  assert.deepEqual(r.holdings.map((h) => h.ticker), ["A"]);
  assert.deepEqual(r.excluded, [
    { ticker: "GONE", reason: "no-data" },
    { ticker: "NEW", reason: "late", from: "2025-09-01", ret: 200 }, // its own move since listing, 10 -> 30
  ]);
  near(r.points[r.points.length - 1].c, 110);
});

test("nothing to hold gives an empty result", () => {
  assert.deepEqual(runBacktest([{ ticker: "X", weight: 1, points: [] }], 10).points, []);
});

test("cap weights fall back to the median for a stock with no figure", () => {
  const w = basketWeights(
    [
      { ticker: "A", mcapCr: 100 },
      { ticker: "B", mcapCr: 300 },
      { ticker: "C", mcapCr: 200 },
      { ticker: "D", mcapCr: null },
    ],
    "mcap",
  );
  assert.equal(w.get("D"), 200);
  assert.equal(basketWeights([{ ticker: "A", mcapCr: 5 }], "equal").get("A"), 1);
});

// ---- stocks joining on their own start date (listed during the period) ----

const late = () => [
  { ticker: "OLD", weight: 1, points: [{ t: "2026-01-01", c: 100 }, { t: "2026-02-01", c: 200 }, { t: "2026-03-01", c: 200 }] },
  // Listed a month in, far past the slack: joins on its first bar.
  { ticker: "NEW", weight: 1, points: [{ t: "2026-02-01", c: 10 }, { t: "2026-03-01", c: 20 }] },
];

test("without joining, a stock listed mid-period is left out as late", () => {
  const r = runBacktest(late(), 10);
  assert.deepEqual(r.holdings.map((h) => h.ticker), ["OLD"]);
  assert.deepEqual(r.excluded, [{ ticker: "NEW", reason: "late", from: "2026-02-01", ret: 100 }]);
});

test("joinLate: a late stock's share waits in cash from day one and buys it on its first bar", () => {
  const r = runBacktest(late(), 10, { joinLate: true });
  assert.deepEqual(r.excluded, []);
  // Half in OLD (doubles to 100 -> 200 on it), half in cash until NEW lists, then NEW doubles.
  assert.deepEqual(r.points.map((p) => p.c), [100, 150, 200]);
  const old = r.holdings.find((h) => h.ticker === "OLD")!;
  const nw = r.holdings.find((h) => h.ticker === "NEW")!;
  // Targets are shares of the whole basket on day one: they total 100%.
  near(old.weight, 0.5);
  near(nw.weight, 0.5);
  assert.equal(nw.joined, "2026-02-01");
  assert.equal(old.joined, undefined);
  near(nw.ret, 100); // its own return from its listing
  near(old.ret, 100);
  // Never rebalanced: each adds its target share times its own return, and they sum to the return.
  near(old.contribution, 50);
  near(nw.contribution, 50);
  near(old.endWeight + nw.endWeight, 1);
  near(nw.endWeight, 0.5);
});

test("joinLate with a calendar: the basket starts on the calendar's first day, flat until the first listing", () => {
  const input = [{ ticker: "NEW", weight: 1, points: [{ t: "2026-02-01", c: 10 }, { t: "2026-03-01", c: 15 }] }];
  const r = runBacktest(input, 10, { joinLate: true, calendar: ["2026-01-01", "2026-01-15", "2026-02-01", "2026-03-01"] });
  assert.deepEqual(r.points.map((p) => p.t), ["2026-01-01", "2026-01-15", "2026-02-01", "2026-03-01"]);
  assert.deepEqual(r.points.map((p) => p.c), [100, 100, 100, 150]);
  near(r.holdings[0].contribution, 50);
});

test("a stock's own start date trims its earlier bars and makes it join then", () => {
  const input = [
    { ticker: "A", weight: 1, points: [{ t: "2026-01-01", c: 10 }, { t: "2026-02-01", c: 10 }, { t: "2026-03-01", c: 10 }] },
    { ticker: "B", weight: 1, from: "2026-02-01", points: [{ t: "2026-01-01", c: 1 }, { t: "2026-02-01", c: 50 }, { t: "2026-03-01", c: 100 }] },
  ];
  const r = runBacktest(input, 10);
  assert.deepEqual(r.points.map((p) => p.c), [100, 100, 150]);
  near(r.holdings.find((h) => h.ticker === "B")!.ret, 100);
});

test("joining with custom-style weights: the newcomer's target is its share of all the weights", () => {
  const input = [
    { ticker: "A", weight: 3, points: [{ t: "2026-01-01", c: 10 }, { t: "2026-02-01", c: 10 }, { t: "2026-03-01", c: 10 }] },
    { ticker: "B", weight: 1, points: [{ t: "2026-02-01", c: 10 }, { t: "2026-03-01", c: 30 }] },
  ];
  const r = runBacktest(input, 10, { joinLate: true });
  near(r.holdings.find((h) => h.ticker === "B")!.weight, 0.25);
  near(r.holdings.find((h) => h.ticker === "A")!.weight, 0.75);
  // B's quarter waits in cash, then triples: +50%.
  near(r.points[2].c, 150);
});

test("with no late stock, joinLate changes nothing", () => {
  const input = [
    { ticker: "A", weight: 1, points: [{ t: "2026-01-01", c: 100 }, { t: "2026-01-02", c: 200 }] },
    { ticker: "B", weight: 1, points: [{ t: "2026-01-01", c: 50 }, { t: "2026-01-02", c: 50 }] },
  ];
  assert.deepEqual(runBacktest(input, 10, { joinLate: true }), runBacktest(input, 10));
});

// ---- market cap weights taken on the first day, not today (no look-ahead) ----

// A and B were both ₹100 Cr three years ago; A rose 200% since, so today's caps are 300 and 100 (75/25).
const ab = () => [
  { ticker: "A", weight: 300, points: [{ t: "2023-12-01", c: 10 }, { t: "2025-06-02", c: 20 }, { t: "2026-12-04", c: 30 }] },
  { ticker: "B", weight: 100, points: [{ t: "2023-12-01", c: 50 }, { t: "2025-06-02", c: 50 }, { t: "2026-12-04", c: 50 }] },
];

test("market cap: bought at the first day's caps, so the A/B basket made +100%, not +150%", () => {
  const r = runBacktest(ab(), 35, { capWeights: true });
  near(r.points[r.points.length - 1].c, 200);
  near(r.holdings.find((h) => h.ticker === "A")!.weight, 0.5);
  // Held at constant shares, the last day's shares are today's caps.
  near(r.holdings.find((h) => h.ticker === "A")!.endWeight, 0.75);
  // Today's caps as fixed weights (the look-ahead this replaces) would have shown +150%.
  near(runBacktest(ab(), 35).points[2].c, 250);
});

test("market cap: equal and custom weights are left as they are", () => {
  const equal = ab().map((s) => ({ ...s, weight: 1 }));
  assert.deepEqual(runBacktest(equal, 35).points, runBacktest(equal, 35, {}).points);
  near(runBacktest(equal, 35).points[2].c, 200);
  // Custom 75/25: no capWeights, so the % are used as typed.
  const custom = ab().map((s) => ({ ...s, weight: s.ticker === "A" ? 75 : 25 }));
  near(runBacktest(custom, 35).holdings[0].weight, 0.75);
  near(runBacktest(custom, 35).points[2].c, 250);
});

test("market cap: a stock listed during the period is sized by its cap when it joins", () => {
  const input = [
    { ticker: "OLD", weight: 100, points: [{ t: "2026-01-01", c: 100 }, { t: "2026-02-01", c: 100 }, { t: "2026-03-01", c: 100 }] },
    // Lists at 10 and doubles: today's cap 200 was 100 at listing, the same as OLD's.
    { ticker: "NEW", weight: 200, points: [{ t: "2026-02-01", c: 10 }, { t: "2026-03-01", c: 20 }] },
  ];
  const r = runBacktest(input, 10, { joinLate: true, capWeights: true });
  near(r.holdings.find((h) => h.ticker === "NEW")!.weight, 0.5);
  near(r.points[r.points.length - 1].c, 150);
});

test("capOn: today's cap moved by the price since; without a usable close today's cap stands", () => {
  near(capOn(300, 10, 30), 100);
  assert.equal(capOn(300, null, 30), 300);
  assert.equal(capOn(300, 10, 0), 300);
  assert.equal(capOn(300, Number.NaN, 30), 300);
  assert.equal(capOn(300, 10, undefined), 300);
});

test("market cap: a stock whose closes can't give a past cap keeps today's", () => {
  // B's latest close is unusable (0), so its weight stays today's 100; A's moves back to 100.
  const input = [
    { ticker: "A", weight: 300, points: [{ t: "2026-01-01", c: 10 }, { t: "2026-01-02", c: 30 }] },
    { ticker: "B", weight: 100, points: [{ t: "2026-01-01", c: 50 }, { t: "2026-01-02", c: 0 }] },
  ];
  near(runBacktest(input, 10, { capWeights: true }).holdings.find((h) => h.ticker === "A")!.weight, 0.5);
});
