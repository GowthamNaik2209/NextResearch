// Hindsight rules (docs/SIGNALS.md section 4d): the rules with the highest return on one stock over
// its last year, found by trying every combination of a fixed list of conditions. A look back, not a
// forecast: with millions of combinations something always fits the past, so the same search is also
// run on the year before and its rules are followed through the last year, to show how they held up.
// Pure (the caller passes the stock's metrics). The search walks trades the way ./engine.ts does (rules read on
// a close, traded at the next one, half the cost on each side) but jumps from trade to trade over
// precomputed days; hindsight.test.ts holds the two to the same figures.
import type { Metrics } from "./compute";
import { runSignals, rangeStart } from "./engine";
import { crossesAbove, crossesBelow } from "./indicators";
import { RANGE_DAYS, type Condition, type Op, type Stops, type Strategy } from "./strategy";

const DAY = 86_400_000;
/** Round-trip cost taken in the search, %: the tester's default. */
export const HINDSIGHT_COST = 0.2;
/** Fewer closes than this (about three months) in the year is too little to search. */
export const MIN_DAYS = 60;
/** The year before is checked only when it holds at least this many closes. */
const MIN_PRIOR_DAYS = 150;
/** A one-day move past this (log) is taken for an unadjusted corporate action: the year isn't searched. */
const MAX_JUMP = 0.6;

function conditionList(): Condition[] {
  const out: Condition[] = [];
  const vs = (m: string, op: Op, r: string) => out.push({ m, op, r });
  const at = (m: string, op: Op, v: number) => out.push({ m, op, v });
  // The price against every level.
  for (const r of ["sma20", "sma50", "sma100", "sma200", "ema9", "ema21", "ema50", "supertrend", "psar", "cloudTop", "cloudBottom", "kijun", "tenkan", "bbUpper", "bbMid", "bbLower", "kcUpper", "kcLower", "vwap20", "dch20", "dcl20", "pivot", "r1", "s1"]) {
    vs("close", "above", r);
    vs("close", "below", r);
  }
  vs("close", "above", "high52");
  vs("close", "above", "dch55");
  vs("close", "below", "low52");
  for (const r of ["sma50", "sma200", "ema21", "supertrend", "bbMid"]) {
    vs("close", "crossAbove", r);
    vs("close", "crossBelow", r);
  }
  vs("close", "crossAbove", "bbLower");
  vs("close", "crossBelow", "bbUpper");
  // One line against its partner.
  const PAIRS = [["ema9", "ema21"], ["ema21", "ema50"], ["sma20", "sma50"], ["sma50", "sma100"], ["sma50", "sma200"], ["tenkan", "kijun"], ["macd", "macdSignal"], ["pdi", "mdi"], ["aroonUp", "aroonDown"], ["stochK", "stochD"], ["obv", "obvSma20"]];
  for (const [a, b] of PAIRS) {
    vs(a, "above", b);
    vs(a, "below", b);
  }
  // Usual levels: above each of the first list, below each of the second.
  const LEVELS: [string, number[], number[]][] = [
    ["macd", [0], [0]],
    ["adx", [25], [20]],
    ["rsi14", [50, 60, 70], [30, 40, 50]],
    ["stochK", [80], [20]],
    ["stochRsi", [80], [20]],
    ["willr", [-20], [-80]],
    ["cci20", [100], [-100]],
    ["roc21", [0, 10], [0, -10]],
    ["roc63", [0], [0]],
    ["roc126", [0], [0]],
    ["roc252", [0], [0]],
    ["mom12_1", [0], [0]],
    ["bbPctB", [0.8], [0.2]],
    ["bbWidth", [20], [10]],
    ["atrPct", [4], [3]],
    ["hv60", [45], [30]],
    ["volRatio", [1.5, 2.5], [0.7]],
    ["mfi14", [50, 80], [20, 50]],
    ["cmf20", [0], [0]],
    ["fromHigh52", [20], [5]],
    ["fromLow52", [30], [10]],
    ["gap", [1], [-1]],
    ["trendPct", [50, 80], [50]],
    ["rsNifty63", [0], [0]],
    ["rsInd63", [0], [0]],
    ["mansfield", [0], [0]],
    ["beta252", [1], [1]],
  ];
  for (const [m, above, below] of LEVELS) {
    for (const v of above) at(m, "above", v);
    for (const v of below) at(m, "below", v);
  }
  for (const m of ["close", "rsi14", "obv", "sma50", "macdHist", "adx"]) {
    out.push({ m, op: "rising", n: 5 }, { m, op: "falling", n: 5 });
  }
  return out;
}

/** Every condition tried, as an entry (alone and in pairs) and as an exit. */
export const HINDSIGHT_CONDITIONS: readonly Condition[] = conditionList();
/** The exit controls tried with each exit condition; the first is none. */
export const HINDSIGHT_STOPS: readonly Stops[] = [{}, { trail: 10 }, { loss: 8 }, { profit: 15 }, { days: 20 }, { atr: 3 }];

export type SearchSpace = { conditions: readonly Condition[]; stops: readonly Stops[] };
const FULL: SearchSpace = { conditions: HINDSIGHT_CONDITIONS, stops: HINDSIGHT_STOPS };

/** The rules found: `ret` their return over the days searched (%), `trades` the closed ones, `tried` the different combinations. */
export type Found = { strategy: Strategy; ret: number; trades: number; tried: number };

const isNum = (v: number | null | undefined): v is number => v != null && Number.isFinite(v);

/** A condition on every day (1 when met on daily checks), or null when the stock lacks its data. */
function metOn(mx: Metrics, c: Condition): Uint8Array | null {
  if (mx.unavailable(c.m) || (c.r && mx.unavailable(c.r))) return null;
  const a = mx.get(c.m);
  const b = c.r ? mx.get(c.r) : (c.v ?? 0);
  const out = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) {
    let met = false;
    if (c.op === "rising" || c.op === "falling") {
      const then = a[i - (c.n ?? 5)], now = a[i];
      met = isNum(now) && isNum(then) && (c.op === "rising" ? now > then : now < then);
    } else if (c.op === "crossAbove") met = crossesAbove(a, b, i);
    else if (c.op === "crossBelow") met = crossesBelow(a, b, i);
    else {
      const x = a[i], y = typeof b === "number" ? b : b[i];
      met = isNum(x) && isNum(y) && (c.op === "above" ? x > y : x < y);
    }
    out[i] = met ? 1 : 0;
  }
  return out;
}

/** Lets other requests on this server run between slices of a search. */
const breathe = () => new Promise<void>((r) => setImmediate(r));
const SLICE_MS = 20;

/**
 * The combination with the highest return from day `from` to day `to` (both included, positions in
 * the stock's bars): one or two entry conditions, with an exit condition, an exit control or both.
 * Ties go to the simpler rules. Null when nothing ever trades.
 */
export async function searchRules(mx: Metrics, from: number, to: number, space: SearchSpace = FULL): Promise<Found | null> {
  const n = to - from + 1;
  if (n < 3) return null;
  const { conditions, stops } = space;
  const px = (mx.ctx.bars.c as number[]).slice(from, to + 1);
  const atr = mx.get("atr22").slice(from, to + 1);
  const met = conditions.map((c) => metOn(mx, c)?.slice(from, to + 1) ?? null);
  const usable = conditions.map((_, i) => i).filter((i) => met[i]);
  let slice = Date.now();
  const pause = async () => {
    if (Date.now() - slice < SLICE_MS) return;
    await breathe();
    slice = Date.now();
  };

  /** The first day on or after each day that a signal is met; `n` when there is none. */
  const nextDay = (s: Uint8Array) => {
    const d = new Int16Array(n + 1).fill(n);
    for (let i = n - 1; i >= 0; i--) d[i] = s[i] ? i : d[i + 1];
    return d;
  };

  // Entries: each condition, then each pair. Two that are met on the same days are tried once.
  const entries: { conds: number[]; next: Int16Array }[] = [];
  const seen = new Set<string>();
  const addEntry = (conds: number[], s: Uint8Array) => {
    // The last close can't open a trade (it would fill on the next one), so it doesn't tell two apart.
    const key = Buffer.from(s.buffer, s.byteOffset, n - 1).toString("latin1");
    if (seen.has(key)) return;
    seen.add(key);
    if (key.includes("\x01")) entries.push({ conds, next: nextDay(s) });
  };
  for (const i of usable) addEntry([i], met[i]!);
  for (let u = 0; u < usable.length; u++) {
    const a = met[usable[u]]!;
    for (let v = u + 1; v < usable.length; v++) {
      const b = met[usable[v]]!;
      const both = new Uint8Array(n);
      for (let i = 0; i < n; i++) both[i] = a[i] & b[i];
      addEntry([usable[u], usable[v]], both);
    }
    await pause();
  }
  if (!entries.length) return null;
  const width = n + 1;
  const next = new Int16Array(entries.length * width);
  entries.forEach((e, j) => next.set(e.next, j * width));

  // The close each exit control fires on, for a trade opened on each day.
  const fires = stops.map((s) => {
    const day = new Int16Array(n).fill(n);
    if (!Object.keys(s).length) return day;
    for (let e = 0; e < n; e++) {
      let peak = px[e];
      for (let i = e; i < n; i++) {
        const p = px[i], a = atr[i];
        peak = Math.max(peak, p);
        if (
          (s.loss && p <= px[e] * (1 - s.loss / 100)) ||
          (s.trail && p <= peak * (1 - s.trail / 100)) ||
          (s.atr && isNum(a) && p <= peak - s.atr * a) ||
          (s.profit && p >= px[e] * (1 + s.profit / 100)) ||
          (s.days && i - e >= s.days)
        ) {
          day[e] = i;
          break;
        }
      }
    }
    return day;
  });

  const half = Math.log(1 - HINDSIGHT_COST / 200);
  const logPx = px.map(Math.log);
  const exitNext = new Map(usable.map((i) => [i, nextDay(met[i]!)]));
  const outOn = new Int16Array(n);
  const gain = new Float64Array(n);
  let top = { log: -Infinity, entry: 0, exit: -1, stop: 0, trades: 0 };
  let tried = 0;
  for (let s = 0; s < stops.length; s++) {
    const none = !Object.keys(stops[s]).length;
    // −1: the exit control alone. With no control there must be an exit condition.
    for (const x of none ? usable : [-1, ...usable]) {
      const rule = x < 0 ? null : exitNext.get(x)!;
      for (let e = 0; e < n; e++) {
        const signal = Math.min(rule ? rule[e] : n, fires[s][e]);
        // Met on the last close (or never): still open, valued at the last close.
        const open = signal >= n - 1;
        outOn[e] = open ? n : signal + 1;
        gain[e] = open ? logPx[n - 1] - logPx[e] + half : logPx[signal + 1] - logPx[e] + 2 * half;
      }
      for (let j = 0, at = 0; j < entries.length; j++, at += width) {
        let day = 0, log = 0, trades = 0;
        for (;;) {
          const signal = next[at + day];
          if (signal >= n - 1) break;
          log += gain[signal + 1];
          day = outOn[signal + 1];
          if (day >= n) break;
          trades++;
        }
        if (log > top.log + 1e-9) top = { log, entry: j, exit: x, stop: s, trades };
      }
      tried += entries.length;
      await pause();
    }
  }
  const strategy: Strategy = {
    entry: { all: true, conds: entries[top.entry].conds.map((i) => conditions[i]) },
    exit: { all: false, conds: top.exit < 0 ? [] : [conditions[top.exit]] },
    stops: { ...stops[top.stop] },
    check: "d",
    cost: HINDSIGHT_COST,
    range: "1Y",
  };
  return { strategy, ret: (Math.exp(top.log) - 1) * 100, trades: top.trades, tried };
}

const jumps = (c: number[], from: number, to: number) => {
  for (let i = Math.max(1, from); i <= to; i++) if (Math.abs(Math.log(c[i] / c[i - 1])) > MAX_JUMP) return true;
  return false;
};

export type Hindsight = {
  /** The rules, marked with the last close they were found on (Strategy.found). */
  strategy: Strategy;
  from: string;
  to: string;
  ret: number;
  hold: number;
  tried: number;
  /**
   * The same search on the year before: what its rules made in that year (`then`) and in the last one
   * (`after`), beside holding in the last one. Null when there isn't a year before to search.
   */
  prior: { from: string; to: string; then: number; after: number; hold: number } | null;
};

export type HindsightAnswer = { ok: true; found: Hindsight } | { ok: false; error: string };

/** A stock's hindsight rules over its last year, with the year-before check. */
export async function hindsightRules(mx: Metrics, rf: number, space: SearchSpace = FULL): Promise<HindsightAnswer> {
  const { t } = mx.ctx.bars;
  const c = mx.ctx.bars.c as number[];
  const last = t.length - 1;
  const from = rangeStart(t, "1Y");
  if (last - from + 1 < MIN_DAYS) return { ok: false, error: "Hindsight rules need at least three months of prices, and this stock doesn't have them yet." };
  if (jumps(c, from, last)) return { ok: false, error: "This stock's price has a one-day jump in the last year that looks like a corporate action, so its past year can't be searched." };
  const best = await searchRules(mx, from, last, space);
  if (!best) return { ok: false, error: "None of the combinations traded this stock in the last year." };
  const hold = (c[last] / c[from] - 1) * 100;

  let prior: Hindsight["prior"] = null;
  const yearBefore = new Date(Date.parse(`${t[from]}T00:00:00Z`) - RANGE_DAYS["1Y"] * DAY).toISOString().slice(0, 10);
  // The whole year before must be there: a first close after its start means the stock listed inside it.
  if (from > 0 && t[0] <= yearBefore) {
    const start = t.findIndex((d) => d >= yearBefore);
    if (from - start >= MIN_PRIOR_DAYS && !jumps(c, start, from)) {
      const old = await searchRules(mx, start, from, space);
      const after = old && runSignals(mx, old.strategy, rf)?.rules.ret;
      if (old && after != null) prior = { from: t[start], to: t[from], then: old.ret, after, hold };
    }
  }
  return { ok: true, found: { strategy: { ...best.strategy, found: t[last] }, from: t[from], to: t[last], ret: best.ret, hold, tried: best.tried, prior } };
}
