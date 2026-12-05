import { test } from "node:test";
import assert from "node:assert/strict";
import type { Metrics } from "@/lib/signals/compute";
import type { BasketData } from "@/lib/signals/data";
import type { MarketStocks } from "@/lib/landing/market-data";
import { PRO_METRIC_BY_ID } from "./catalogue";
import type { ProRow } from "./state";
import { fillMarket, type ProDeps } from "./build";
import { pickLatestQuarters, type Holding } from "./holdings";

const DAY = "2026-12-04";

/** A stand-in for the signals engine: each id reads `values[id]` on the one (last) bar. */
function fakeMx(values: Record<string, number | null>, opts: { unavailable?: Record<string, string>; notLoaded?: string[]; day?: string } = {}): Metrics {
  return {
    ctx: { bars: { t: [opts.day ?? DAY], c: [values.close ?? null] } },
    unavailable: (id: string) => opts.unavailable?.[id] ?? null,
    notLoaded: (id: string) => !!opts.notLoaded?.includes(id),
    get: (id: string) => [values[id] ?? null],
  } as unknown as Metrics;
}

const FULL = {
  close: 110, sma20: 100, sma50: 120, sma200: 100, ema21: 110, ema50: 88, supertrend: 105, macd: 2, macdSignal: 1,
  cloudTop: 100, cloudBottom: 115, dch20: 108, adx: 31, volRatio: 1.8, rsi14: 72, bbPctB: 0.9, atrPct: 2.5,
  rsInd63: 4, rsNifty63: 6, mansfield: 3, mom12_1: 25, stochK: 81, mfi14: 64,
};

const row = (ticker: string, extra: Partial<ProRow["values"]> = {}): ProRow => ({
  ticker,
  name: ticker + " Ltd",
  layer: "Layer",
  values: { mcap: 1000, ret3y: 12, fromHigh52: -3, near52High: -3, trendPct: 70, kind: "Operating company", ...extra },
  why: {},
});

type Stock = Metrics | "missing" | "hang" | "throw";

function deps(stocks: Record<string, Stock>, over: Partial<ProDeps> = {}): ProDeps {
  return {
    loadBasket: async (tickers: string[]): Promise<BasketData | null> => {
      const out: BasketData = { stocks: [], missing: [], nifty: [{ t: DAY, c: 25_000 }] };
      for (const t of tickers) {
        const s = stocks[t] ?? "missing";
        if (s === "hang") await new Promise(() => {});
        else if (s === "throw") throw new Error("store blip");
        else if (s === "missing") out.missing.push(t);
        else out.stocks.push({ ticker: t, mx: s });
      }
      return out;
    },
    marketStocks: async () =>
      ({ asOf: DAY, movers: {}, up: {}, stocks: Object.fromEntries(Object.keys(stocks).map((t) => [t, { n: t, r: [1, 2, 3, 4, 5, 6, 7] }])) }) as unknown as MarketStocks,
    holdings: async () => new Map<string, Holding>(),
    chart1y: async () => [
      { t: "2026-01-01", c: 100 },
      { t: "2026-03-01", c: 120 },
      { t: "2026-06-01", c: 90 },
      { t: "2026-12-04", c: 110 },
    ],
    budgetMs: 200,
    storePaused: () => false,
    ...over,
  };
}

test("distance filters read (close / level − 1) × 100: close 110 over SMA 200 at 100 is +10", async () => {
  const { rows, pending } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }));
  const v = rows[0].values;
  assert.deepEqual(pending, []);
  assert.equal(v.aboveSma200, 10);
  assert.equal(v.aboveSma20, 10);
  assert.ok(Math.abs((v.aboveSma50 as number) - (110 / 120 - 1) * 100) < 1e-4, "kept to four decimals");
  assert.equal(v.aboveEma21, 0);
  assert.equal(v.aboveEma50, 25);
  assert.equal(v.goldenCross, 20);
});

test("yes/no filters and the filters that show a reading", async () => {
  const { rows } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }));
  const v = rows[0].values;
  assert.equal(v.supertrendUp, true);
  assert.equal(v.macdUp, true);
  assert.equal(v.aboveCloud, false, "110 is under the cloud's top edge of 115");
  assert.equal(v.break20, true);
  assert.equal(v.trending, 31);
  assert.equal(v.volSpike, 1.8);
  assert.equal(v.rsiAbove70, 72);
  assert.equal(v.rsiBelow30, 72);
});

test("readings map one to one (adx → adx14)", async () => {
  const { rows } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }));
  const v = rows[0].values;
  assert.equal(v.rsi14, 72);
  assert.equal(v.adx14, 31);
  assert.equal(v.bbPctB, 0.9);
  assert.equal(v.atrPct, 2.5);
  assert.equal(v.volRatio, 1.8);
  assert.equal(v.rsInd63, 4);
  assert.equal(v.rsNifty63, 6);
  assert.equal(v.mansfield, 3);
  assert.equal(v.mom12_1, 25);
  assert.equal(v.stochK, 81);
  assert.equal(v.mfi14, 64);
});

test("a reading that can't be worked out gives its reason, and so does every filter built on it", async () => {
  const hl = "needs the day's high and low, which this stock's prices don't have";
  const mx = fakeMx(FULL, { unavailable: { atrPct: hl, adx: hl, supertrend: hl } });
  const { rows, pending } = await fillMarket([row("AAA")], deps({ AAA: mx }));
  const r = rows[0];
  assert.deepEqual(pending, []);
  for (const id of ["atrPct", "adx14", "trending", "supertrendUp"]) {
    assert.equal(r.values[id], null, id);
    assert.equal(r.why[id], "Needs the day's high and low, which this stock's prices don't have", id);
  }
  assert.equal(r.values.rsi14, 72, "the others still read");
});

test("a level too new to read (no value) says so", async () => {
  const { rows } = await fillMarket([row("AAA")], deps({ AAA: fakeMx({ ...FULL, sma200: null }) }));
  assert.equal(rows[0].values.aboveSma200, null);
  assert.equal(rows[0].why.aboveSma200, "Not enough price history yet");
  assert.equal(rows[0].values.goldenCross, null);
  assert.equal(rows[0].why.goldenCross, "Not enough price history yet");
});

test("RS vs industry before the covered-stock comparison is built: null with its reason, not pending", async () => {
  const { rows, pending } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL, { notLoaded: ["rsInd63"] }) }));
  assert.equal(rows[0].values.rsInd63, null);
  assert.equal(rows[0].why.rsInd63, "Industry comparison still loading");
  assert.deepEqual(pending, []);
});

test("a stock whose prices are still loading at the deadline: pending, 'Prices loading', company-table figures kept", async () => {
  const { rows, pending } = await fillMarket([row("AAA"), row("SLOW")], deps({ AAA: fakeMx(FULL), SLOW: "hang" }));
  assert.deepEqual(pending, ["SLOW"]);
  const slow = rows.find((r) => r.ticker === "SLOW")!;
  assert.equal(slow.values.rsi14, null);
  assert.equal(slow.why.rsi14, "Prices loading");
  assert.equal(slow.why.aboveSma200, "Prices loading");
  assert.equal(slow.why.maxFall1y, "Prices loading");
  assert.equal(slow.values.mcap, 1000);
  assert.equal(slow.values.near52High, -3, "R1: near52High stays the company table's");
  assert.equal(rows.find((r) => r.ticker === "AAA")!.values.rsi14, 72, "the stock that loaded still reads");
});

test("a read that fails is retried later (pending), not taken as no history", async () => {
  const { rows, pending } = await fillMarket([row("BAD")], deps({ BAD: "throw" }));
  assert.deepEqual(pending, ["BAD"]);
  assert.equal(rows[0].why.rsi14, "Prices loading");
});

test("a stock with no price series at all: 'No price history', not pending (so the table can be kept)", async () => {
  const { rows, pending } = await fillMarket([row("NEW")], deps({ NEW: "missing" }, { chart1y: async () => null }));
  assert.deepEqual(pending, []);
  assert.equal(rows[0].values.rsi14, null);
  assert.equal(rows[0].why.rsi14, "No price history");
  assert.equal(rows[0].why.aboveSma200, "No price history");
  assert.equal(rows[0].why.maxFall1y, "No price history");
});

test("missing while the price store is pausing counts as still loading", async () => {
  const { rows, pending } = await fillMarket([row("NEW")], deps({ NEW: "missing" }, { storePaused: () => true }));
  assert.deepEqual(pending, ["NEW"]);
  assert.equal(rows[0].why.rsi14, "Prices loading");
});

test("ret1d…ret1y come from the market returns in PERIODS order; 3Y stays the company table's", async () => {
  const { rows } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }));
  const v = rows[0].values;
  assert.deepEqual([v.ret1d, v.ret1w, v.ret1m, v.ret3m, v.ret6m, v.ret1y], [1, 2, 3, 4, 5, 6]);
  assert.equal(v.ret3y, 12);
});

test("returns not worked out yet: 'Prices loading' and every stock pending", async () => {
  const { rows, pending } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }, { marketStocks: async () => null }));
  assert.equal(rows[0].values.ret1d, null);
  assert.equal(rows[0].why.ret1y, "Prices loading");
  assert.deepEqual(pending, ["AAA"]);
});

test("a stock the market returns don't carry, or a period it has no return for", async () => {
  const ms = async () => ({ asOf: DAY, movers: {}, up: {}, stocks: { AAA: { n: "A", r: [1, null, 3, 4, 5, null, 7] } } }) as unknown as MarketStocks;
  const { rows } = await fillMarket([row("AAA"), row("BBB")], deps({ AAA: fakeMx(FULL), BBB: fakeMx(FULL) }, { marketStocks: ms }));
  assert.equal(rows[0].values.ret1w, null);
  assert.equal(rows[0].why.ret1w, "Not enough price history yet");
  assert.equal(rows[1].values.ret1d, null);
  assert.equal(rows[1].why.ret1d, "No price history");
});

test("largest fall 1Y is the 1-year closes' deepest drop", async () => {
  const { rows } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }));
  assert.equal(rows[0].values.maxFall1y, -25);
});

test("shareholding: values and quarter changes; a trust gets the unitholding reason; others say none stored", async () => {
  const h: Holding = { quarter: "2026-09-30", promoters: 51.34, fii: 24.03, dii: 20.83, public: 3.71, shareholders: 1355725, dPromoters: 0, dFii: -0.3, dDii: 0.21 };
  const { rows } = await fillMarket(
    [row("AAA"), row("EMBASSY", { kind: "Trust (REIT/InvIT)" }), row("CCC")],
    deps({ AAA: fakeMx(FULL), EMBASSY: fakeMx(FULL), CCC: fakeMx(FULL) }, { holdings: async () => new Map([["AAA", h]]) }),
  );
  const [a, trust, c] = rows;
  assert.equal(a.values.promoters, 51.34);
  assert.equal(a.values.dFii, -0.3);
  assert.equal(a.values.dDii, 0.21);
  assert.equal(a.values.shareholders, 1355725);
  for (const id of ["promoters", "fii", "dii", "public", "shareholders", "dPromoters", "dFii", "dDii"]) {
    assert.equal(trust.values[id], null);
    assert.equal(trust.why[id], "REITs and InvITs file unitholding, which the shareholding table doesn't carry", id);
    assert.equal(c.why[id], "No shareholding stored", id);
  }
});

test("a quarter change with no quarter before it says so", async () => {
  const h: Holding = { quarter: "2026-09-30", promoters: 60, fii: null, dii: 10, public: 30, shareholders: null, dPromoters: null, dFii: null, dDii: null };
  const { rows } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }, { holdings: async () => new Map([["AAA", h]]) }));
  assert.equal(rows[0].why.dPromoters, "No earlier quarter stored");
  assert.equal(rows[0].why.fii, "Not reported");
  assert.equal(rows[0].why.shareholders, "Not reported");
});

test("shareholding that can't be read: the stocks are asked again (pending), nothing breaks", async () => {
  const { rows, pending } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }, { holdings: async () => Promise.reject(new Error("pooler")) }));
  assert.deepEqual(pending, ["AAA"]);
  assert.equal(rows[0].why.promoters, "Shareholding loading");
  assert.equal(rows[0].values.rsi14, 72);
});

test("as-of: the latest bar day and the latest quarter used", async () => {
  const h: Holding = { quarter: "2026-09-30", promoters: 1, fii: 1, dii: 1, public: 1, shareholders: 1, dPromoters: 0, dFii: 0, dDii: 0 };
  const out = await fillMarket(
    [row("AAA"), row("BBB")],
    deps({ AAA: fakeMx(FULL, { day: "2026-12-03" }), BBB: fakeMx(FULL) }, { holdings: async () => new Map([["AAA", h], ["BBB", { ...h, quarter: "2026-06-30" }]]) }),
  );
  assert.deepEqual(out.asOf, { prices: DAY, holdings: "2026-09-30" });
  const none = await fillMarket([row("NEW")], deps({ NEW: "missing" }));
  assert.deepEqual(none.asOf, { prices: null, holdings: null });
});

test("the rows passed in are not changed, Task 2's figures stay, and every id is a catalogue metric", async () => {
  const input = [row("AAA"), row("SLOW")];
  const before = JSON.stringify(input);
  const { rows } = await fillMarket(input, deps({ AAA: fakeMx(FULL), SLOW: "hang" }));
  assert.equal(JSON.stringify(input), before);
  for (const r of rows) {
    assert.equal(r.values.fromHigh52, -3);
    assert.equal(r.values.near52High, -3);
    assert.equal(r.values.trendPct, 70);
    for (const id of [...Object.keys(r.values), ...Object.keys(r.why)]) assert.ok(PRO_METRIC_BY_ID.has(id), id);
    for (const [id, v] of Object.entries(r.values)) if (v === null) assert.ok(r.why[id], `${r.ticker} ${id} has a reason`);
  }
});

test("pickLatestQuarters: quarter-ends only, latest and the one before, changes in points", () => {
  const q = (ticker: string, day: string, promoters: number | null, fii = 10) => ({ ticker, quarter: new Date(day + "T00:00:00Z"), promoters, fii, dii: 5, public: 20, shareholders: 100 });
  const got = pickLatestQuarters([
    q("AAA", "2026-10-31", 99),
    q("AAA", "2026-09-30", 51.34, 24.03),
    q("AAA", "2026-06-30", 51.34, 24.33),
    q("AAA", "2026-03-31", 40),
    q("BBB", "2026-06-30", null),
  ]);
  const a = got.get("AAA")!;
  assert.equal(a.quarter, "2026-09-30");
  assert.equal(a.promoters, 51.34);
  assert.equal(a.dPromoters, 0);
  assert.ok(Math.abs(a.dFii! - -0.3) < 1e-9);
  const b = got.get("BBB")!;
  assert.equal(b.quarter, "2026-06-30");
  assert.equal(b.dPromoters, null);
  assert.equal(b.dFii, null);
  assert.equal(got.has("CCC"), false);
});
