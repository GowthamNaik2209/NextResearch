// The store-key test reads the price store (read-only): DATABASE_URL must be set before the Prisma client loads.
import "dotenv/config";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import type { Metrics } from "@/lib/signals/compute";
import { PanelPending, type BasketData } from "@/lib/signals/data";
import type { MarketStocks } from "@/lib/landing/market-data";
import { PRO_METRIC_BY_ID } from "./catalogue";
import type { ProRow } from "./state";
import { cached } from "@/lib/live/cache";
import { storedDailyBars } from "@/lib/prices/store";
import { prisma } from "@/lib/prisma";
import { fallOver, fillMarket, isPartial, storedSeriesOf, yearFall, ytdReturn, type ProDeps } from "./build";
import { pickLatestQuarters, previousQuarterEnd, yearBeforeQuarterEnd, type Holding } from "./holdings";

const DAY = "2026-12-04";

/** A stand-in for the signals engine: each id reads `values[id]` on the last bar; `closes` are the bars before it. */
function fakeMx(
  values: Record<string, number | null>,
  opts: { unavailable?: Record<string, string>; notLoaded?: string[]; day?: string; closes?: { t: string; c: number }[] } = {},
): Metrics {
  const before = opts.closes ?? [];
  const t = [...before.map((p) => p.t), opts.day ?? DAY];
  const c = [...before.map((p) => p.c), values.close ?? null];
  const atLast = (v: number | null) => [...before.map(() => null), v];
  return {
    ctx: { bars: { t, c } },
    unavailable: (id: string) => opts.unavailable?.[id] ?? null,
    notLoaded: (id: string) => !!opts.notLoaded?.includes(id),
    get: (id: string) => atLast(values[id] ?? null),
  } as unknown as Metrics;
}
const YEAR = [
  { t: "2025-06-01", c: 200 }, // over a year before the last close: left out
  { t: "2026-01-01", c: 100 },
  { t: "2026-03-01", c: 120 },
  { t: "2026-06-01", c: 90 },
];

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
    // The store answered "no series" for every stock the fake lists as missing.
    storedSeries: () => "none",
    budgetMs: 200,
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
  const { rows, pending } = await fillMarket([row("NEW")], deps({ NEW: "missing" }));
  assert.deepEqual(pending, []);
  assert.equal(rows[0].values.rsi14, null);
  assert.equal(rows[0].why.rsi14, "No price history");
  assert.equal(rows[0].why.aboveSma200, "No price history");
  assert.equal(rows[0].why.maxFall1y, "No price history");
});

test("a read skipped by a store pause that has ended by the end of the ask is still loading, per stock", async () => {
  // The pause covers only SKIP's read: it is over before the ask ends, so a check at the end would miss it.
  const pausedFor = new Set<string>();
  const base = deps({ OK: fakeMx(FULL), SKIP: "missing", NEW: "missing" });
  const out = await fillMarket([row("OK"), row("SKIP"), row("NEW")], {
    ...base,
    loadBasket: async (tickers, needPanel, wait) => {
      if (tickers[0] === "SKIP") pausedFor.add("SKIP");
      return base.loadBasket(tickers, needPanel, wait);
    },
    // What the store holds as each read settles: nothing for the skipped read, "no series" for NEW.
    storedSeries: (t) => {
      const skipped = pausedFor.delete(t);
      return skipped ? "unread" : "none";
    },
  });
  assert.equal(pausedFor.size, 0, "the pause is over by the end");
  assert.deepEqual(out.pending, ["SKIP"]);
  assert.equal(out.rows[1].why.rsi14, "Prices loading");
  assert.equal(out.rows[2].why.rsi14, "No price history");
});

test("a plain failed read (the store turns it into no bars) is still loading, not 'No price history'", async () => {
  const { rows, pending } = await fillMarket([row("BAD")], deps({ BAD: "missing" }, { storedSeries: () => "unread" }));
  assert.deepEqual(pending, ["BAD"]);
  assert.equal(rows[0].why.rsi14, "Prices loading");
  assert.equal(rows[0].why.maxFall1y, "Prices loading");
});

test("a series too short for the readings says so and is not pending", async () => {
  const { rows, pending } = await fillMarket([row("IPO")], deps({ IPO: "missing" }, { storedSeries: () => "short" }));
  assert.deepEqual(pending, []);
  assert.equal(rows[0].why.rsi14, "Not enough price history yet");
});

test("storedSeriesOf reads the price store's held answer: none held, a held 'no series', a held series", async () => {
  assert.equal(storedSeriesOf("PT-NEVER-READ"), "unread");
  await cached("store2:PT-NO-SERIES:ohlc", 30 * 60 * 1000, async () => null);
  assert.equal(storedSeriesOf("PT-NO-SERIES"), "none");
  await cached("store2:PT-SHORT:ohlc", 30 * 60 * 1000, async () => ({ source: "yahoo", exchange: "NSE", bars: [] }));
  assert.equal(storedSeriesOf("PT-SHORT"), "short");
  await cached("store2:PT-FAILED:ohlc", 30 * 60 * 1000, async () => Promise.reject(new Error("pooler"))).catch(() => {});
  assert.equal(storedSeriesOf("PT-FAILED"), "unread", "a failed read is not held");
});

test("ret1d…ret6m come from the market returns in PERIODS order; 1Y and 3Y stay the company table's", async () => {
  const { rows } = await fillMarket([row("AAA", { ret1y: 9 })], deps({ AAA: fakeMx(FULL) }));
  const v = rows[0].values;
  assert.deepEqual([v.ret1d, v.ret1w, v.ret1m, v.ret3m, v.ret6m], [1, 2, 3, 4, 5]);
  // The 1-year return is the one 1Y vs Nifty 50, Sharpe 1Y and Trend are worked out from, not the market returns' 6.
  assert.equal(v.ret1y, 9);
  assert.equal(v.ret3y, 12);
});

test("market returns down (null or failing): 'Returns not available right now', nobody pending", async () => {
  for (const marketStocks of [async () => null, async () => Promise.reject(new Error("landing build"))]) {
    const { rows, pending } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }, { marketStocks }));
    assert.equal(rows[0].values.ret1d, null);
    assert.equal(rows[0].why.ret6m, "Returns not available right now");
    assert.deepEqual(pending, []);
    assert.equal(rows[0].values.rsi14, 72);
  }
});

test("a stock the market returns don't carry, or a period it has no return for", async () => {
  const ms = async () => ({ asOf: DAY, movers: {}, up: {}, stocks: { AAA: { n: "A", r: [1, null, 3, 4, 5, null, 7] } } }) as unknown as MarketStocks;
  const { rows } = await fillMarket([row("AAA"), row("BBB")], deps({ AAA: fakeMx(FULL), BBB: fakeMx(FULL) }, { marketStocks: ms }));
  assert.equal(rows[0].values.ret1w, null);
  assert.equal(rows[0].why.ret1w, "Not enough price history yet");
  assert.equal(rows[1].values.ret1d, null);
  assert.equal(rows[1].why.ret1d, "Returns not available right now");
});

test("largest fall 1Y is the deepest drop over the last year of the bars already loaded (one read per stock)", async () => {
  const { rows } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL, { closes: YEAR }) }));
  assert.equal(rows[0].values.maxFall1y, -25, "120 to 90; the 200 over a year back is left out");
  const one = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }));
  assert.equal(one.rows[0].values.maxFall1y, null);
  assert.equal(one.rows[0].why.maxFall1y, "Not enough price history yet");
  assert.equal(yearFall(fakeMx({ close: 50 }, { closes: [{ t: "2026-11-01", c: 100 }] })), -50);
});

test("the industry comparison is asked for without waiting; while it builds, stocks load without it and aren't pending", async () => {
  const calls: string[] = [];
  let first = true;
  const base = deps({ AAA: fakeMx(FULL, { notLoaded: ["rsInd63"] }), BBB: fakeMx(FULL, { notLoaded: ["rsInd63"] }) });
  const loadBasket: ProDeps["loadBasket"] = async (tickers, needPanel, wait) => {
    calls.push(`${tickers.join(",")}:${needPanel}:${wait ?? ""}`);
    if (needPanel && first) {
      first = false;
      throw new PanelPending();
    }
    return base.loadBasket(tickers, needPanel, wait);
  };
  const out = await fillMarket([row("AAA"), row("BBB")], { ...base, loadBasket });
  assert.equal(calls[0], "AAA:true:0", "asks for the panel with no wait");
  assert.ok(calls.includes("AAA:false:"), "then reads the stock without it");
  assert.equal(out.panelLoading, true);
  assert.deepEqual(out.pending, []);
  for (const r of out.rows) {
    assert.equal(r.values.rsInd63, null);
    assert.equal(r.why.rsInd63, "Industry comparison still loading");
    assert.equal(r.values.rsi14, 72);
  }
  const built = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }));
  assert.equal(built.panelLoading, false);
  assert.equal(built.rows[0].values.rsInd63, 4);
});

test("shareholding: values and quarter changes; a trust gets the unitholding reason; others say none stored", async () => {
  const h: Holding = { quarter: "2026-09-30", promoters: 51.34, fii: 24.03, dii: 20.83, public: 3.71, shareholders: 1355725, dPromoters: 0, dFii: -0.3, dDii: 0.21, dPromoters1y: -0.5, dFii1y: 1.2, dShareholders1y: 12.5 };
  const { rows } = await fillMarket(
    [row("AAA"), row("EMBASSY", { kind: "Trust (REIT/InvIT)" }), row("CCC")],
    deps({ AAA: fakeMx(FULL), EMBASSY: fakeMx(FULL), CCC: fakeMx(FULL) }, { holdings: async () => new Map([["AAA", h]]) }),
  );
  const [a, trust, c] = rows;
  assert.equal(a.values.promoters, 51.34);
  assert.equal(a.values.dFii, -0.3);
  assert.equal(a.values.dDii, 0.21);
  assert.equal(a.values.shareholders, 1355725);
  assert.equal(a.values.dPromoters1y, -0.5);
  assert.equal(a.values.dFii1y, 1.2);
  assert.equal(a.values.dShareholders1y, 12.5);
  for (const id of ["promoters", "fii", "dii", "public", "shareholders", "dPromoters", "dFii", "dDii", "dPromoters1y", "dFii1y", "dShareholders1y"]) {
    assert.equal(trust.values[id], null);
    assert.equal(trust.why[id], "REITs and InvITs file unitholding, which the shareholding table doesn't carry", id);
    assert.equal(c.why[id], "No shareholding stored", id);
  }
});

test("a quarter change with no quarter before it says so", async () => {
  const h: Holding = { quarter: "2026-09-30", promoters: 60, fii: null, dii: 10, public: 30, shareholders: null, dPromoters: null, dFii: null, dDii: null, dPromoters1y: null, dFii1y: 2, dShareholders1y: null };
  const { rows } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }, { holdings: async () => new Map([["AAA", h]]) }));
  assert.equal(rows[0].why.dPromoters, "No earlier quarter stored");
  assert.equal(rows[0].why.dPromoters1y, "No quarter a year back stored");
  assert.equal(rows[0].why.fii, "Not reported");
  assert.equal(rows[0].why.shareholders, "Not reported");
});

test("shareholding that can't be read: blank with a reason, not pending (pending is only for prices still loading)", async () => {
  const { rows, pending } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }, { holdings: async () => Promise.reject(new Error("pooler")) }));
  assert.deepEqual(pending, []);
  assert.equal(rows[0].values.promoters, null);
  assert.equal(rows[0].why.promoters, "Shareholding not available right now");
  assert.equal(rows[0].values.rsi14, 72);
});

test("as-of: the latest bar day and the latest quarter used", async () => {
  const h: Holding = { quarter: "2026-09-30", promoters: 1, fii: 1, dii: 1, public: 1, shareholders: 1, dPromoters: 0, dFii: 0, dDii: 0, dPromoters1y: 0, dFii1y: 0, dShareholders1y: 0 };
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

test("storedSeriesOf follows the real price store: fails if store.ts renames its cache key or outlives its lifetime", async () => {
  // A ticker with no series: the store holds "no series" (null), under its own key and lifetime.
  assert.equal(await storedDailyBars("PT-NO-SUCH-TICKER", "5Y"), null);
  assert.equal(storedSeriesOf("PT-NO-SUCH-TICKER"), "none");
  // A stored series: held as itself.
  assert.ok(await storedDailyBars("RELIANCE", "5Y"), "RELIANCE has stored bars");
  assert.equal(storedSeriesOf("RELIANCE"), "short");
});

test("a cold list keeps reading after the ask (one pass at a time): asks while it runs join it, a later ask has every stock", async () => {
  const tickers = Array.from({ length: 10 }, (_, i) => `S${i}`);
  const calls = new Map<string, number>();
  const base = deps(Object.fromEntries(tickers.map((t) => [t, fakeMx(FULL)])), { budgetMs: 30 });
  const d: ProDeps = {
    ...base,
    loadBasket: async (list, needPanel, wait) => {
      const n = (calls.get(list[0]) ?? 0) + 1;
      calls.set(list[0], n);
      // A first read takes 80 ms; a repeat is answered from the store's caches at once.
      if (n === 1) await new Promise((r) => setTimeout(r, 80));
      return base.loadBasket(list, needPanel, wait);
    },
  };
  const rows = tickers.map((t) => row(t));
  const [one, two] = await Promise.all([fillMarket(rows, d), fillMarket(rows, d)]);
  assert.equal(one.pending.length, 10, "nothing read by the 30 ms deadline");
  assert.equal(two.pending.length, 10);
  await new Promise((r) => setTimeout(r, 70));
  const three = await fillMarket(rows, d);
  assert.equal(three.pending.length, 2, "the pass kept reading after the first asks: the first 8 are in");
  await new Promise((r) => setTimeout(r, 300));
  assert.deepEqual([...calls.values()], tickers.map(() => 1), "one pass: every stock read once, whichever ask came");
  const four = await fillMarket(rows, d);
  assert.deepEqual(four.pending, [], "after the pass, an ask has every stock");
});

test("market returns down: the table is partial (not kept), so it is asked again", async () => {
  for (const marketStocks of [async () => null, async () => Promise.reject(new Error("landing build"))]) {
    const f = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }, { marketStocks }));
    assert.equal(f.marketDown, true);
    assert.equal(f.holdingsDown, false);
    assert.deepEqual(f.pending, []);
    assert.equal(isPartial(f, false), true);
  }
});

test("shareholding down: the table is partial (not kept), so it is asked again", async () => {
  const f = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }, { holdings: async () => Promise.reject(new Error("pooler")) }));
  assert.equal(f.holdingsDown, true);
  assert.equal(f.marketDown, false);
  assert.deepEqual(f.pending, []);
  assert.equal(isPartial(f, false), true);
});

test("market and shareholding both read and nothing pending: complete (kept); any other gap stays partial", async () => {
  const f = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }));
  assert.equal(f.marketDown, false);
  assert.equal(f.holdingsDown, false);
  assert.equal(f.panelLoading, false);
  assert.deepEqual(f.pending, []);
  assert.equal(isPartial(f, false), false);
  assert.equal(isPartial(f, true), true, "price statistics still loading");
  assert.equal(isPartial({ ...f, panelLoading: true }, false), true, "industry comparison still building");
  assert.equal(isPartial({ ...f, pending: ["AAA"] }, false), true, "a stock still loading");
});

test("previousQuarterEnd steps back one quarter end, across the year", () => {
  assert.equal(previousQuarterEnd("2026-09-30"), "2026-06-30");
  assert.equal(previousQuarterEnd("2026-06-30"), "2026-03-31");
  assert.equal(previousQuarterEnd("2026-03-31"), "2025-12-31");
  assert.equal(previousQuarterEnd("2026-12-31"), "2026-09-30");
});

test("pickLatestQuarters: a change only over the quarter right before; a missing quarter gives none", () => {
  const q = (ticker: string, day: string, promoters: number) => ({ ticker, quarter: new Date(day + "T00:00:00Z"), promoters, fii: 10, dii: 5, public: 20, shareholders: 100 });
  const got = pickLatestQuarters([
    q("GAP", "2026-09-30", 55),
    q("GAP", "2026-03-31", 50), // June is missing: no quarter-on-quarter change
    q("YR", "2026-03-31", 40),
    q("YR", "2025-12-31", 41),
  ]);
  const gap = got.get("GAP")!;
  assert.equal(gap.quarter, "2026-09-30");
  assert.equal(gap.promoters, 55);
  assert.equal(gap.dPromoters, null);
  assert.equal(gap.dFii, null);
  assert.equal(gap.dDii, null);
  assert.equal(got.get("YR")!.dPromoters, -1, "March over the December before, across the year");
});

test("a two-quarter gap reads 'No earlier quarter stored' in the table", async () => {
  const h = pickLatestQuarters([
    { ticker: "AAA", quarter: new Date("2026-09-30T00:00:00Z"), promoters: 55, fii: 10, dii: 5, public: 30, shareholders: 100 },
    { ticker: "AAA", quarter: new Date("2026-03-31T00:00:00Z"), promoters: 50, fii: 10, dii: 5, public: 35, shareholders: 90 },
  ]);
  const { rows } = await fillMarket([row("AAA")], deps({ AAA: fakeMx(FULL) }, { holdings: async () => h }));
  assert.equal(rows[0].values.dPromoters, null);
  assert.equal(rows[0].why.dPromoters, "No earlier quarter stored");
  assert.equal(rows[0].values.promoters, 55);
});

after(() => prisma.$disconnect());

test("fallOver: the 3-year fall needs closes covering the 3 years; a younger series has none", () => {
  const closes = [
    { t: "2023-11-20", c: 100 },
    { t: "2024-06-01", c: 200 },
    { t: "2025-01-01", c: 80 },
    { t: "2026-06-01", c: 150 },
  ];
  const mx = fakeMx({ close: 120 }, { closes });
  const near = (a: number | null, b: number) => assert.ok(a != null && Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);
  near(fallOver(mx, 3 * 365 + 1, true), -60); // 200 -> 80
  near(yearFall(mx), -20); // within the last year: 150 -> 120
  const young = fakeMx({ close: 120 }, { closes: closes.slice(2) });
  assert.equal(fallOver(young, 3 * 365 + 1, true), null);
});

test("ytdReturn: from the last close of the year before; none with no close that old", () => {
  const ytd = ytdReturn(fakeMx({ close: 110 }, { closes: [{ t: "2025-12-30", c: 90 }, { t: "2025-12-31", c: 100 }, { t: "2026-03-01", c: 105 }] }));
  assert.ok(ytd != null && Math.abs(ytd - 10) < 1e-9);
  assert.equal(ytdReturn(fakeMx({ close: 110 }, { closes: [{ t: "2026-02-01", c: 100 }] })), null);
});


test("pickLatestQuarters: 1-year changes against the same quarter a year before", () => {
  const q = (day: string, promoters: number, fii: number, shareholders: number) => ({ ticker: "AAA", quarter: new Date(day + "T00:00:00Z"), promoters, fii, dii: 5, public: 20, shareholders });
  const got = pickLatestQuarters([q("2026-09-30", 50, 20, 1200), q("2026-06-30", 51, 19, 1100), q("2025-09-30", 52.5, 17, 1000)]).get("AAA")!;
  assert.equal(got.dPromoters1y, -2.5);
  assert.equal(got.dFii1y, 3);
  assert.ok(Math.abs(got.dShareholders1y! - 20) < 1e-9);
  assert.equal(yearBeforeQuarterEnd("2026-03-31"), "2025-03-31");
  const none = pickLatestQuarters([q("2026-09-30", 50, 20, 1200), q("2026-06-30", 51, 19, 1100)]).get("AAA")!;
  assert.equal(none.dPromoters1y, null);
  assert.equal(none.dShareholders1y, null);
});
