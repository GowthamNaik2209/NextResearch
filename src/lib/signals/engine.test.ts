import { test } from "node:test";
import assert from "node:assert/strict";
import { Metrics, alignTo, dataGaps, type DailyBars } from "./compute";
import { isCheckDay, runSignals } from "./engine";
import { readingsNow } from "./readings";
import { runBasketSignals } from "./basket";
import { slotWeights } from "./weighting";
import { NSE_HOLIDAYS } from "@/lib/financials/trading-day";
import { decodeStrategy, encodeStrategy, parseStrategy, PRESETS, type Strategy } from "./strategy";

const near = (a: number | null | undefined, b: number, eps = 1e-6) => assert.ok(a != null && Math.abs(a - b) < eps, `${a} != ${b}`);

// Weekdays from Mon 6 Jan 2025, one bar per close; highs and lows 1% either side unless given.
function bars(closes: number[], opts: { hl?: boolean } = {}): DailyBars {
  const t: string[] = [];
  let d = Date.UTC(2025, 0, 6);
  while (t.length < closes.length) {
    const wd = new Date(d).getUTCDay();
    if (wd !== 0 && wd !== 6) t.push(new Date(d).toISOString().slice(0, 10));
    d += 86_400_000;
  }
  const hl = opts.hl !== false;
  return { t, o: closes.map((c) => (hl ? c : null)), h: closes.map((c) => (hl ? c * 1.01 : null)), l: closes.map((c) => (hl ? c * 0.99 : null)), c: closes, v: closes.map(() => 1000) };
}

const metrics = (b: DailyBars) => new Metrics({ bars: b, nifty: b.c.map(() => 100), panel: null, gaps: dataGaps(b) });

const strat = (s: Partial<Strategy>): Strategy => ({ entry: { all: true, conds: [] }, exit: { all: false, conds: [] }, stops: {}, check: "d", cost: 0, range: "5Y", ...s });

test("a rule met on a close trades at the next close, not the same one", () => {
  // Price steps above 105 on day 3; entry trades at day 4's close (110), exit rule (below 105) on day 6 trades on day 7.
  const c = [100, 101, 102, 106, 110, 108, 104, 90, 95];
  const s = strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 105 }] }, exit: { all: false, conds: [{ m: "close", op: "below", v: 105 }] } });
  const r = runSignals(metrics(bars(c)), s, 0)!;
  assert.equal(r.trades.length, 1);
  const [first] = r.trades;
  assert.equal(first.entryPx, 110);
  assert.equal(first.exitPx, 90);
  assert.equal(first.reason, "rule");
  near(first.ret, (90 / 110 - 1) * 100);
  // Why: the entry rule was met on 106 (the close before), the exit on 104.
  assert.equal(first.entrySignal?.values.close, 106);
  assert.equal(first.exitSignal?.values.close, 104);
  // 95 stays under 105, so no new entry: out at the end.
  assert.equal(r.now.in, false);
});

test("costs come off half on each side", () => {
  const c = [100, 100, 106, 110, 120, 100, 100];
  const s = strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 105 }] }, exit: { all: false, conds: [{ m: "close", op: "below", v: 105 }] }, cost: 1 });
  const r = runSignals(metrics(bars(c)), s, 0)!;
  const t = r.trades[0];
  // In at 110 (the close after 106), signal out on 100, out at the next close, 100.
  assert.equal(t.entryPx, 110);
  assert.equal(t.exitPx, 100);
  near(t.ret, ((100 * 0.995) / (110 / 0.995) - 1) * 100);
  near(r.curve[r.curve.length - 1].rules, 100 * 0.995 * (100 / 110) * 0.995);
});

test("a trailing stop exits on the close after the price falls that far from its peak", () => {
  const c = [100, 101, 110, 120, 130, 125, 116, 115, 140];
  const s = strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 100.5 }] }, stops: { trail: 10 } });
  const r = runSignals(metrics(bars(c)), s, 0)!;
  const t = r.trades[0];
  assert.equal(t.entryPx, 110);
  // Peak 130; 116 is 10.8% below -> exits at the next close, 115.
  assert.equal(t.reason, "trail");
  assert.equal(t.exitPx, 115);
});

test("stop loss, take profit and time stop", () => {
  const entry = { all: true, conds: [{ m: "close", op: "above" as const, v: 100.5 }] };
  const loss = runSignals(metrics(bars([100, 101, 100, 92, 90, 95])), strat({ entry, stops: { loss: 5 } }), 0)!;
  assert.equal(loss.trades[0].reason, "loss");
  assert.equal(loss.trades[0].exitPx, 90);
  const profit = runSignals(metrics(bars([100, 101, 100, 112, 115, 95])), strat({ entry, stops: { profit: 10 } }), 0)!;
  assert.equal(profit.trades[0].reason, "profit");
  assert.equal(profit.trades[0].exitPx, 115);
  const time = runSignals(metrics(bars([100, 101, 102, 103, 104, 105, 106])), strat({ entry, stops: { days: 2 } }), 0)!;
  assert.equal(time.trades[0].reason, "days");
  assert.equal(time.trades[0].days, 3);
});

test("the newest close counts as a weekly or monthly check only when its week or month is over", () => {
  // Wed 8 Jan 2025 is the newest close: mid-week, so no weekly check; a Friday newest close is one.
  const midweek = bars(new Array(3).fill(100));
  assert.equal(isCheckDay(midweek.t, 2, "w"), false);
  assert.equal(isCheckDay(midweek.t, 2, "d"), true);
  const friday = bars(new Array(5).fill(100));
  assert.equal(isCheckDay(friday.t, 4, "w"), true);
  assert.equal(isCheckDay(friday.t, 4, "m"), false);
  // Fri 31 Jan 2025: the month's last weekday.
  const monthEnd = bars(new Array(20).fill(100));
  assert.equal(monthEnd.t[19], "2025-01-31");
  assert.equal(isCheckDay(monthEnd.t, 19, "m"), true);
});

test("a holiday Friday makes the Thursday close the week's check", () => {
  const fri = [...NSE_HOLIDAYS].find((d) => new Date(`${d}T00:00:00Z`).getUTCDay() === 5);
  assert.ok(fri, "the calendar has a Friday holiday");
  const thu = new Date(Date.parse(`${fri}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const wed = new Date(Date.parse(`${fri}T00:00:00Z`) - 2 * 86_400_000).toISOString().slice(0, 10);
  assert.equal(isCheckDay([wed, thu], 1, "w"), true);
  assert.equal(isCheckDay([wed], 0, "w"), false);
});

test("a weekly rule met mid-week is not reported as met on the newest close", () => {
  const b = bars([100, 100, 110]);
  const r = runSignals(metrics(b), strat({ check: "w", entry: { all: true, conds: [{ m: "close", op: "above", v: 105 }] } }), 0)!;
  assert.equal(r.pending, null);
});

test("weekly checks read the rules only on each week's last close", () => {
  const b = bars(new Array(10).fill(100));
  // 6-10 Jan, 13-17 Jan: Fridays are index 4 and 9.
  const fridays = b.t.map((_, i) => isCheckDay(b.t, i, "w")).flatMap((x, i) => (x ? [i] : []));
  assert.deepEqual(fridays, [4, 9]);
  const months = bars(new Array(25).fill(100));
  const ends = months.t.map((_, i) => isCheckDay(months.t, i, "m")).flatMap((x, i) => (x ? [i] : []));
  assert.equal(months.t[ends[0]], "2025-01-31");
});

test("a monthly cross is read from the month before's last close, not the day before", () => {
  // Fri 31 Jan 2025 is index 19, Fri 28 Feb index 39. The price steps over 105 mid-February and stays.
  const c = [...new Array(30).fill(100), ...new Array(15).fill(110)];
  const b = bars(c);
  assert.equal(b.t[19], "2025-01-31");
  assert.equal(b.t[39], "2025-02-28");
  const s = strat({ check: "m", entry: { all: true, conds: [{ m: "close", op: "crossAbove", v: 105 }] } });
  const r = runSignals(metrics(b), s, 0)!;
  assert.equal(r.trades.length, 1);
  assert.equal(r.trades[0].entrySignal?.t, "2025-02-28");
  assert.equal(r.trades[0].entryT, b.t[40]);
  // Daily checks still read the cross on the day it happens.
  const d = runSignals(metrics(b), { ...s, check: "d" }, 0)!;
  assert.equal(d.trades[0].entrySignal?.t, b.t[30]);
});

test("a cross that reverses before the month ends is not a monthly cross", () => {
  const c = [...new Array(30).fill(100), ...new Array(5).fill(110), ...new Array(10).fill(100)];
  const s = strat({ check: "m", entry: { all: true, conds: [{ m: "close", op: "crossAbove", v: 105 }] } });
  assert.equal(runSignals(metrics(bars(c)), s, 0)!.trades.length, 0);
});

test("weekly crosses below are read from the week before's last close, for exits too", () => {
  // Weeks of 6, 13, 20 and 27 Jan: the price rises mid-week 2 and falls back mid-week 3, so the
  // crosses are read on Fri 17 Jan (from Fri 10 Jan) and Fri 24 Jan (from Fri 17 Jan).
  const c = [...new Array(7).fill(100), ...new Array(6).fill(110), ...new Array(7).fill(100)];
  const s = strat({
    check: "w",
    entry: { all: true, conds: [{ m: "close", op: "crossAbove", v: 105 }] },
    exit: { all: false, conds: [{ m: "close", op: "crossBelow", v: 105 }] },
  });
  const r = runSignals(metrics(bars(c)), s, 0)!;
  assert.equal(r.trades.length, 1);
  assert.equal(r.trades[0].entrySignal?.t, "2025-01-17");
  assert.equal(r.trades[0].exitSignal?.t, "2025-01-24");
  assert.equal(r.trades[0].reason, "rule");
});

test("an exit with no rules and no controls holds to the end, as an open trade", () => {
  const c = [100, 110, 120, 130];
  const r = runSignals(metrics(bars(c)), strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 105 }] } }), 0)!;
  assert.equal(r.trades.length, 1);
  assert.equal(r.trades[0].reason, "open");
  assert.equal(r.now.in, true);
  assert.equal(r.stats.closed, 0);
});

test("rules that never enter have no Sharpe or Sortino, not a huge number", () => {
  const r = runSignals(metrics(bars([100, 101, 102, 103, 104])), strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 1000 }] } }), 0.055)!;
  assert.equal(r.trades.length, 0);
  assert.equal(r.rules.sharpe, null);
  assert.equal(r.rules.sortino, null);
});

test("a signal on the last close is reported as pending", () => {
  const r = runSignals(metrics(bars([100, 100, 100, 110])), strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 105 }] } }), 0)!;
  assert.equal(r.pending, "entry");
  assert.equal(r.trades.length, 0);
});

test("the Nifty is carried onto the stock's days", () => {
  assert.deepEqual(alignTo(["2025-01-01", "2025-01-02", "2025-01-03"], [{ t: "2025-01-01", c: 1 }, { t: "2025-01-03", c: 3 }]), [1, 1, 3]);
  assert.deepEqual(alignTo(["2025-01-01"], [{ t: "2025-01-02", c: 1 }]), [null]);
});

test("closes-only prices make the high/low indicators unavailable, not wrong", () => {
  const b = bars(Array.from({ length: 300 }, (_, i) => 100 + i), { hl: false });
  const mx = metrics(b);
  assert.ok(mx.unavailable("adx"));
  assert.equal(mx.unavailable("rsi14"), null);
  assert.equal(mx.unavailable("high52"), null);
  const rd = readingsNow(mx);
  assert.ok(rd.find((x) => x.id === "supertrend")?.unavailable);
  assert.equal(rd.find((x) => x.id === "sma200")?.state, "Price above");
});

test("Readings now show the site's Trend, not the price-store ranking", () => {
  const mx = metrics(bars(Array.from({ length: 30 }, (_, i) => 100 + i)));
  const tr = (x: ReturnType<typeof readingsNow>) => x.find((r) => r.id === "trendPct")!;
  assert.equal(tr(readingsNow(mx, 48)).value, 48);
  assert.equal(tr(readingsNow(mx, 85)).state, "Top fifth");
  assert.equal(tr(readingsNow(mx, null)).state, "Too new");
});

test("strategies are checked: unknown indicators, mismatched kinds, numbers kept in range", () => {
  assert.equal(parseStrategy({ entry: { conds: [] } }).ok, false);
  assert.equal(parseStrategy({ entry: { conds: [{ m: "nope", op: "above", v: 1 }] } }).ok, false);
  assert.equal(parseStrategy({ entry: { conds: [{ m: "rsi14", op: "above", r: "sma200" }] } }).ok, false);
  const p = parseStrategy({ entry: { conds: [{ m: "close", op: "crossAbove", r: "sma200" }] }, stops: { trail: 99, days: 3.6 }, cost: 9, range: "10Y", check: "x" });
  assert.ok(p.ok);
  if (p.ok) {
    assert.equal(p.strategy.stops.trail, 60);
    assert.equal(p.strategy.stops.days, 4);
    assert.equal(p.strategy.cost, 2);
    assert.equal(p.strategy.range, "5Y");
    assert.equal(p.strategy.check, "d");
  }
});

test("every preset is a valid strategy and survives the URL", () => {
  for (const pr of PRESETS) {
    const p = parseStrategy(pr.strategy);
    assert.ok(p.ok, pr.id);
    assert.deepEqual(decodeStrategy(encodeStrategy(pr.strategy)), p.ok ? p.strategy : null, pr.id);
  }
  assert.equal(decodeStrategy("not-base64!!"), null);
});

test("figures: a steady 1% a day stock held for the range", () => {
  const c = Array.from({ length: 260 }, (_, i) => 100 * 1.001 ** i);
  const r = runSignals(metrics(bars(c)), strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 0 }] } }), 0)!;
  assert.equal(r.hold.maxDd, 0);
  // About a year of closes: under MIN_CAGR_YEARS, so no yearly rate, only the plain return.
  assert.equal(r.hold.cagr, null);
  near(r.hold.ret!, (r.curve[r.curve.length - 1].price / r.curve[0].price - 1) * 100);
  assert.ok((r.hold.ret as number) > 20);
  assert.equal(r.trades[0].entryT, r.curve[1].t);
  near(r.stats.timeIn, ((r.curve.length - 1) / r.curve.length) * 100);
});

test("a basket is the average of its stocks' slots, an idle slot in cash", () => {
  const up = bars([100, 101, 106, 110, 120, 130]);
  const flat = bars([100, 100, 100, 100, 100, 100]);
  const s = strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 105 }] } });
  const r = runBasketSignals([{ ticker: "UP", mx: metrics(up) }, { ticker: "FLAT", mx: metrics(flat) }], s, 0, up.t, up.c.map(() => 100))!;
  // UP: in at 110 (the close after 106), worth 130/110 of its slot at the end; FLAT never enters.
  near(r.curve[r.curve.length - 1].rules, (100 * (130 / 110) + 100) / 2);
  near(r.curve[r.curve.length - 1].hold, (130 + 100) / 2);
  assert.deepEqual(r.curve.map((p) => p.held), [0, 0, 0, 1, 1, 1]);
  assert.equal(r.stocks.find((x) => x.ticker === "UP")?.in, true);
  assert.equal(r.stocks.find((x) => x.ticker === "FLAT")?.in, false);
  near(r.stats.timeIn, (3 / 6 / 2) * 100);
});

test("a weighted basket sizes each slot by its weight, and custom % size only the stocks given one", () => {
  const up = bars([100, 101, 106, 110, 120, 130]);
  const flat = bars([100, 100, 100, 100, 100, 100]);
  const s = strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 105 }] } });
  // Custom 75/25 (the user's own %, used as they are).
  const w = slotWeights([{ ticker: "UP", mcapCr: 1 }, { ticker: "FLAT", mcapCr: 1 }], { scheme: "custom", weights: { UP: 75, FLAT: 25 } });
  const r = runBasketSignals([{ ticker: "UP", mx: metrics(up) }, { ticker: "FLAT", mx: metrics(flat) }], s, 0, up.t, up.c.map(() => 100), w ?? undefined)!;
  near(r.curve[r.curve.length - 1].rules, 0.75 * 100 * (130 / 110) + 0.25 * 100);
  near(r.curve[r.curve.length - 1].hold, 0.75 * 130 + 0.25 * 100);
  near(r.weights.find((x) => x.ticker === "UP")!.share, 75);
  near(r.stats.timeIn, (3 / 6) * 75);
  assert.deepEqual([...slotWeights([{ ticker: "UP", mcapCr: 1 }, { ticker: "FLAT", mcapCr: 1 }], { scheme: "custom", weights: { UP: 40 } })!], [["UP", 40], ["FLAT", 0]]);
  assert.equal(slotWeights([{ ticker: "UP", mcapCr: 1 }], { scheme: "equal" }), null);
});

test("market cap slots are sized by the caps on the range's first day, not today's", () => {
  // A and B were both worth 100 on day one; A tripled, so today's caps are 300 and 100 (75/25).
  const a = bars([100, 150, 200, 300]);
  const b = bars([100, 100, 100, 100]);
  const s = strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 0 }] } });
  const w = slotWeights([{ ticker: "A", mcapCr: 300 }, { ticker: "B", mcapCr: 100 }], { scheme: "mcap" });
  const r = runBasketSignals([{ ticker: "A", mx: metrics(a) }, { ticker: "B", mx: metrics(b) }], s, 0, a.t, a.c.map(() => 100), w ?? undefined)!;
  near(r.weights.find((x) => x.ticker === "A")!.share, 50);
  // Held: +100% (half the money tripled), not the +150% today's 75/25 would show.
  near(r.curve[r.curve.length - 1].hold, 200);
});

test("market cap slots: a stock listed during the range is sized by its cap at listing", () => {
  const old = bars([100, 100, 100, 100, 100, 100]);
  // NEW lists on the 4th day at 50 and doubles; today's cap 200 → 100 at listing, the same as OLD's.
  const late = bars([50, 75, 100]);
  late.t = old.t.slice(3);
  const s = strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 0 }] } });
  const w = slotWeights([{ ticker: "OLD", mcapCr: 100 }, { ticker: "NEW", mcapCr: 200 }], { scheme: "mcap" });
  const r = runBasketSignals([{ ticker: "OLD", mx: metrics(old) }, { ticker: "NEW", mx: metrics(late) }], s, 0, old.t, old.c.map(() => 100), w ?? undefined)!;
  near(r.weights.find((x) => x.ticker === "NEW")!.share, 50);
});

test("market cap slots: equal and custom weights are untouched by the move back to the first day", () => {
  const a = bars([100, 150, 200, 300]);
  const b = bars([100, 100, 100, 100]);
  const s = strat({ entry: { all: true, conds: [{ m: "close", op: "above", v: 0 }] } });
  const run = (w?: Map<string, number>) => runBasketSignals([{ ticker: "A", mx: metrics(a) }, { ticker: "B", mx: metrics(b) }], s, 0, a.t, a.c.map(() => 100), w)!;
  near(run(slotWeights([], { scheme: "equal" }) ?? undefined).weights[0].share, 50);
  near(run(slotWeights([{ ticker: "A", mcapCr: 300 }, { ticker: "B", mcapCr: 100 }], { scheme: "custom", weights: { A: 75, B: 25 } })!).weights[0].share, 75);
  // A plain map of the same figures (not TodayCaps) is taken as given.
  near(run(new Map([["A", 300], ["B", 100]])).weights[0].share, 75);
});

// Rebalancing a basket's slots (basket.ts walkSlots, the basket page's rules).
// 320 weekdays from 6 Jan 2025 span 15 month starts and 5 quarter starts after the first day.
const wave = (n: number, base: number, drift: number, swing: number, period: number) => Array.from({ length: n }, (_, i) => base * (1 + drift * i) * (1 + swing * Math.sin(i / period)));
const rebFixture = () => {
  const a = bars(wave(320, 100, 0.004, 0.12, 9));
  const b = bars(wave(320, 50, -0.0005, 0.2, 14));
  const c = bars(wave(320, 200, 0.001, 0.05, 23));
  // In above the 20-day average, out below it: slots move between stock and cash many times.
  const s = strat({ entry: { all: true, conds: [{ m: "close", op: "above", r: "sma20" }] }, exit: { all: false, conds: [{ m: "close", op: "below", r: "sma20" }] }, cost: 0.2 });
  const stocks = [{ ticker: "A", mx: metrics(a) }, { ticker: "B", mx: metrics(b) }, { ticker: "C", mx: metrics(c) }];
  return { a, b, c, s, stocks, days: a.t, nifty: a.c.map((_, i) => 100 + i) };
};

test("slot weights sum to 100% under every weighting, and the last day's shares too", () => {
  const { s, stocks, days, nifty } = rebFixture();
  const list = [{ ticker: "A", mcapCr: 900 }, { ticker: "B", mcapCr: 100 }, { ticker: "C", mcapCr: null }];
  for (const w of [null, slotWeights(list, { scheme: "mcap" }), slotWeights(list, { scheme: "custom", weights: { A: 50, B: 30, C: 20 } })]) {
    for (const rule of ["never", "monthly", "quarterly", "drift"] as const) {
      const r = runBasketSignals(stocks, s, 0, days, nifty, w ?? undefined, { rule, band: 5 })!;
      near(r.weights.reduce((n, x) => n + x.share, 0), 100);
      near(r.stocks.reduce((n, x) => n + x.shareNow, 0), 100);
    }
  }
});

test("rebalancing off is the basket as it has always been: the weighted average of its slots", () => {
  const { s, stocks, days, nifty } = rebFixture();
  const w = slotWeights([{ ticker: "A", mcapCr: 900 }, { ticker: "B", mcapCr: 100 }, { ticker: "C", mcapCr: 300 }], { scheme: "custom", weights: { A: 50, B: 30, C: 20 } })!;
  const plain = runBasketSignals(stocks, s, 0, days, nifty, w)!;
  const never = runBasketSignals(stocks, s, 0, days, nifty, w, { rule: "never", band: 5 })!;
  assert.deepEqual(never, plain);
  assert.equal(plain.rebalances.length, 0);
  // Each day: 50/30/20 of the three one-stock backtests, to the last digit.
  const one = stocks.map((x) => runSignals(x.mx, s, 0)!);
  plain.curve.forEach((p, i) => {
    assert.equal(p.rules, one[0].curve[i].rules * 0.5 + one[1].curve[i].rules * 0.3 + one[2].curve[i].rules * 0.2);
    assert.equal(p.hold, one[0].curve[i].hold * 0.5 + one[1].curve[i].hold * 0.3 + one[2].curve[i].hold * 0.2);
  });
});

test("monthly and quarterly rebalancing set every slot back to its target on the first trading day of the period", () => {
  const { s, stocks, days, nifty } = rebFixture();
  const one = stocks.map((x) => runSignals(x.mx, s, 0)!);
  for (const rule of ["monthly", "quarterly"] as const) {
    const r = runBasketSignals(stocks, s, 0, days, nifty, undefined, { rule, band: 5 })!;
    const firsts = days.filter((t, i) => i > 0 && (rule === "monthly" ? t.slice(0, 7) !== days[i - 1].slice(0, 7) : Math.floor((Number(t.slice(5, 7)) - 1) / 3) !== Math.floor((Number(days[i - 1].slice(5, 7)) - 1) / 3)));
    // A rebalance is listed on each of those days that had something to move: none while every slot
    // is still in cash at its target (the first weeks, before the 20-day average exists).
    const entered = [...one.map((x) => x.trades[0].entryT)].sort()[0];
    assert.deepEqual(r.rebalances.map((x) => x.t), firsts.filter((t) => t > entered));
    assert.ok(r.rebalances.length >= (rule === "monthly" ? 12 : 3));
    // Walked by hand: slots move with their own one-stock backtest, and are equal again after each of those days.
    let v = [1 / 3, 1 / 3, 1 / 3];
    days.forEach((t, i) => {
      if (i > 0) v = v.map((x, k) => (x * one[k].curve[i].rules) / one[k].curve[i - 1].rules);
      const total = v[0] + v[1] + v[2];
      if (firsts.includes(t)) v = v.map(() => total / 3);
      near(r.curve[i].rules, total * 100, 1e-9);
    });
    // It differs from the basket left alone, and no money is made or lost by the rebalance itself.
    const left = runBasketSignals(stocks, s, 0, days, nifty)!;
    assert.ok(Math.abs(left.curve.at(-1)!.rules - r.curve.at(-1)!.rules) > 1e-6);
  }
});

test("the held line is rebalanced the same way, and matches the basket page's rebalanced backtest", async () => {
  const { runRebalanced } = await import("@/lib/baskets/rebalance");
  const { a, b, c, s, stocks, days, nifty } = rebFixture();
  const pts = (x: DailyBars) => x.t.map((t, i) => ({ t, c: x.c[i] as number }));
  for (const rule of ["monthly", "quarterly", "drift"] as const) {
    const r = runBasketSignals(stocks, s, 0, days, nifty, undefined, { rule, band: 5 })!;
    const page = runRebalanced([{ ticker: "A", weight: 1, points: pts(a) }, { ticker: "B", weight: 1, points: pts(b) }, { ticker: "C", weight: 1, points: pts(c) }], 10, rule, 5);
    assert.equal(page.points.length, r.curve.length);
    page.points.forEach((p, i) => near(r.curve[i].hold, p.c, 1e-8));
  }
  // By market cap the held basket stays at its caps, so rebalancing it changes nothing.
  const caps = slotWeights([{ ticker: "A", mcapCr: 900 }, { ticker: "B", mcapCr: 100 }, { ticker: "C", mcapCr: 300 }], { scheme: "mcap" })!;
  const left = runBasketSignals(stocks, s, 0, days, nifty, caps)!;
  const reb = runBasketSignals(stocks, s, 0, days, nifty, caps, { rule: "monthly", band: 5 })!;
  left.curve.forEach((p, i) => near(reb.curve[i].hold, p.hold, 1e-8));
});

test("drift rebalancing waits for a slot to leave the band, then trades on the next close", () => {
  const { s, stocks, days, nifty } = rebFixture();
  const wide = runBasketSignals(stocks, s, 0, days, nifty, undefined, { rule: "drift", band: 50 })!;
  const left = runBasketSignals(stocks, s, 0, days, nifty)!;
  assert.equal(wide.rebalances.length, 0);
  wide.curve.forEach((p, i) => near(p.rules, left.curve[i].rules, 1e-9));
  const tight = runBasketSignals(stocks, s, 0, days, nifty, undefined, { rule: "drift", band: 2 })!;
  assert.ok(tight.rebalances.length > 0);
  assert.ok(tight.rebalances.every((x) => x.turnover > 0 && x.t > days[1]));
});

test("basket settings ride in the strategy only when set, and a stock's strategy drops them", async () => {
  const { tidyStrategy, rebalanceOf } = await import("./strategy");
  const base = { entry: { all: true, conds: [{ m: "close", op: "above", r: "sma200" }] }, exit: { all: false, conds: [] }, stops: {}, check: "d", cost: 0.2, range: "5Y" };
  // Rules saved before these settings existed read as they did: no weighting, never rebalanced.
  const old = parseStrategy(base);
  assert.ok(old.ok);
  assert.deepEqual(Object.keys(old.strategy), ["entry", "exit", "stops", "check", "cost", "range"]);
  assert.deepEqual(rebalanceOf(old.strategy), { rule: "never", band: 5 });
  const set = parseStrategy({ ...base, weighting: "mcap", rebalance: "drift", band: 10 });
  assert.ok(set.ok);
  assert.deepEqual([set.strategy.weighting, set.strategy.rebalance, set.strategy.band], ["mcap", "drift", 10]);
  assert.deepEqual(decodeStrategy(encodeStrategy(set.strategy)), set.strategy);
  // Junk and the defaults are left out; a band without the drift rule too.
  const junk = parseStrategy({ ...base, weighting: "biggest", rebalance: "never", band: 10 });
  assert.ok(junk.ok);
  assert.deepEqual(junk.strategy, old.strategy);
  assert.deepEqual(tidyStrategy(set.strategy, "stock"), old.strategy);
});
