import { test } from "node:test";
import assert from "node:assert/strict";
import { Metrics, dataGaps, type DailyBars } from "./compute";
import { runSignals } from "./engine";
import { HINDSIGHT_CONDITIONS, HINDSIGHT_STOPS, hindsightRules, searchRules, type SearchSpace } from "./hindsight";
import { METRICS } from "./metrics";
import { decodeStrategy, editsRules, encodeStrategy, parseCondition, type Strategy } from "./strategy";

// A repeatable random walk on weekdays ending Wed 30 Dec 2026, with ranges, gaps and volume.
function walk(n: number, seed: number, over: Partial<{ hl: boolean }> = {}): DailyBars {
  let z = seed;
  const rnd = () => (z = (z * 48271) % 2147483647) / 2147483647;
  const t: string[] = [];
  for (let d = Date.UTC(2026, 11, 30); t.length < n; d -= 86_400_000) {
    const wd = new Date(d).getUTCDay();
    if (wd !== 0 && wd !== 6) t.unshift(new Date(d).toISOString().slice(0, 10));
  }
  const c: number[] = [100];
  while (c.length < n) c.push(c[c.length - 1] * (1 + (rnd() - 0.49) * 0.06));
  const hl = over.hl !== false;
  return {
    t,
    c,
    o: c.map((x) => (hl ? x * (1 + (rnd() - 0.5) * 0.02) : null)),
    h: c.map((x) => (hl ? x * (1.011 + rnd() * 0.01) : null)),
    l: c.map((x) => (hl ? x * (0.989 - rnd() * 0.01) : null)),
    v: c.map(() => 1000 + Math.floor(rnd() * 5000)),
  };
}
const metrics = (b: DailyBars) => new Metrics({ bars: b, nifty: b.c.map((_, i) => 100 + i * 0.05), panel: null, panelAsked: true, gaps: dataGaps(b) });
const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

const SMALL: SearchSpace = {
  conditions: [
    { m: "close", op: "above", r: "sma20" },
    { m: "close", op: "crossBelow", r: "bbMid" },
    { m: "rsi14", op: "below", v: 50 },
    { m: "macdHist", op: "rising", n: 5 },
    { m: "volRatio", op: "above", v: 1.5 },
    { m: "roc21", op: "above", v: 0 },
  ],
  stops: HINDSIGHT_STOPS,
};

test("the search finds what running every combination through the engine finds", async () => {
  for (const seed of [7, 99, 2024]) {
    const mx = metrics(walk(560, seed));
    const n = mx.ctx.bars.t.length;
    const from = mx.ctx.bars.t.findIndex((d) => d >= "2025-12-29");
    const got = (await searchRules(mx, from, n - 1, SMALL))!;
    let top = -Infinity;
    const cs = SMALL.conditions;
    const entries = [...cs.map((c) => [c]), ...cs.flatMap((a, i) => cs.slice(i + 1).map((b) => [a, b]))];
    for (const conds of entries)
      for (const stops of SMALL.stops)
        for (const x of [null, ...cs]) {
          if (!x && !Object.keys(stops).length) continue;
          const s: Strategy = { entry: { all: true, conds }, exit: { all: false, conds: x ? [x] : [] }, stops, check: "d", cost: 0.2, range: "1Y" };
          const r = runSignals(mx, s, 0)!;
          if (r.trades.length) top = Math.max(top, r.rules.ret!);
        }
    near(got.ret, top);
    const again = runSignals(mx, got.strategy, 0)!;
    near(again.rules.ret!, got.ret);
    assert.equal(again.stats.closed, got.trades);
  }
});

test("over the full list, the rules found give the same return in the engine", async () => {
  const mx = metrics(walk(560, 5));
  const got = await hindsightRules(mx, 0.05);
  assert.ok(got.ok);
  const f = got.found;
  const r = runSignals(mx, f.strategy, 0.05)!;
  near(r.rules.ret!, f.ret);
  near(r.hold.ret!, f.hold);
  assert.equal(r.from, f.from);
  assert.equal(r.to, f.to);
  assert.equal(f.strategy.found, f.to);
  assert.ok(f.tried > 1_000_000, String(f.tried));
});

test("the year before is searched on its own days only, and followed into the last year", async () => {
  const b = walk(800, 11);
  const mx = metrics(b);
  const got = await hindsightRules(mx, 0, SMALL);
  assert.ok(got.ok && got.found.prior);
  const p = got.found.prior;
  assert.equal(p.to, got.found.from);
  // Changing the last year's prices can't change what the year before found.
  const at = b.t.indexOf(p.to);
  const c2 = (b.c as number[]).map((x, i) => (i > at ? x * (1 + 0.0004 * (i - at)) : x));
  const got2 = await hindsightRules(metrics({ ...b, c: c2 }), 0, SMALL);
  assert.ok(got2.ok && got2.found.prior);
  near(got2.found.prior.then, p.then);
  assert.notEqual(got2.found.prior.after, p.after);
});

test("a stock without the year before gets no check; a short or broken history gets a reason", async () => {
  const young = await hindsightRules(metrics(walk(200, 3)), 0, SMALL);
  assert.ok(young.ok);
  assert.equal(young.found.prior, null);
  const short = await hindsightRules(metrics(walk(40, 3)), 0, SMALL);
  assert.ok(!short.ok && /three months/.test(short.error));
  const b = walk(300, 3);
  const split = await hindsightRules(metrics({ ...b, c: (b.c as number[]).map((x, i) => (i > 250 ? x / 5 : x)) }), 0, SMALL);
  assert.ok(!split.ok && /corporate action/.test(split.error));
});

test("a stock with closes only is searched without the indicators it can't give", async () => {
  const got = await hindsightRules(metrics(walk(300, 21, { hl: false })), 0);
  assert.ok(got.ok);
  const need = new Set(METRICS.filter((m) => m.needs?.includes("hl")).map((m) => m.id));
  for (const c of [...got.found.strategy.entry.conds, ...got.found.strategy.exit.conds]) assert.ok(!need.has(c.m) && !need.has(c.r ?? ""), c.m);
  assert.equal(got.found.strategy.stops.atr, undefined);
});

test("every indicator is in the list, and every condition is one the tester takes as it is", () => {
  const used = new Set(HINDSIGHT_CONDITIONS.flatMap((c) => [c.m, c.r ?? c.m]));
  assert.deepEqual(METRICS.filter((m) => !used.has(m.id)).map((m) => m.id), []);
  for (const c of HINDSIGHT_CONDITIONS) assert.deepEqual(parseCondition(c), { ok: true, cond: c });
});

test("picking the same setting again, or another range or cost, isn't an edit of the rules", () => {
  const s: Strategy = { entry: { all: true, conds: [{ m: "rsi14", op: "below", v: 30 }] }, exit: { all: false, conds: [] }, stops: { days: 20 }, check: "d", cost: 0.2, range: "1Y" };
  assert.equal(editsRules(s, { check: "d" }), false);
  assert.equal(editsRules(s, { entry: { all: true, conds: [{ m: "rsi14", op: "below", v: 30 }] } }), false);
  assert.equal(editsRules(s, { range: "5Y", cost: 0 }), false);
  assert.equal(editsRules(s, { check: "w" }), true);
  assert.equal(editsRules(s, { stops: {} }), true);
  assert.equal(editsRules(s, { entry: { all: true, conds: [{ m: "rsi14", op: "below", v: 35 }] } }), true);
});

test("the found day travels in the link, and nothing else passes for one", () => {
  const s: Strategy = { entry: { all: true, conds: [{ m: "rsi14", op: "below", v: 30 }] }, exit: { all: false, conds: [] }, stops: { days: 20 }, check: "d", cost: 0.2, range: "1Y", found: "2026-12-31" };
  assert.deepEqual(decodeStrategy(encodeStrategy(s)), s);
  assert.equal(decodeStrategy(encodeStrategy({ ...s, found: "<b>today</b>" }))!.found, undefined);
  assert.equal(decodeStrategy(encodeStrategy({ ...s, found: "2026-13-45" }))!.found, undefined);
});
