// Signal backtests on a basket (docs/SIGNALS.md section 4): the same rules run on every stock, each
// in its own slot sized by the basket's weighting (equal, market cap or the user's own %), so a slot
// is in its stock while the rules hold it and in cash otherwise. The basket's value is the weighted
// average of its slots (each a one-stock backtest, ./engine.ts), and "held" is every stock bought on
// the first day in those weights and kept. A stock listed after the range starts keeps its slot in
// cash until its first close.
// Rebalancing (the basket page's rules, lib/baskets/strategy.ts): never, and each slot grows or
// shrinks on its own from the first day; monthly, quarterly or on drift, and on each rebalance day
// every slot, the cash of a stock the rules are out of included, is set back to its target share of
// the basket (walkSlots). "Held" is rebalanced the same way, so the two lines differ only by the rules.
// Pure, so it is unit-tested.
import { figures, runSignals, SPLIT_AT, splitPart, tradeStats, type ExitReason, type Figures, type SignalResult, type Trade } from "./engine";
import type { Metrics } from "./compute";
import type { Strategy } from "./strategy";
import { TodayCaps } from "./weighting";
import { capOn } from "@/lib/baskets/backtest";
import { newPeriod } from "@/lib/baskets/walk";
import type { Rebalance } from "@/lib/baskets/rebalance";
import type { RebalanceRule } from "@/lib/baskets/strategy";

export type BasketTrade = Trade & { ticker: string };

export type BasketStockResult = {
  ticker: string;
  closed: number;
  winRate: number | null;
  /** Growth of the stock's slot over the range under the rules, and bought and held, %. */
  rulesRet: number | null;
  holdRet: number | null;
  timeIn: number;
  in: boolean;
  pending: "entry" | "exit" | null;
  pendingReason: ExitReason | null;
  /** In a trade: the close it was bought at and how the trade stands, %. Out: the last exit, or null. */
  since: string | null;
  openRet: number | null;
  /** Its slot's share of the basket under the rules on the last day, % (stock or cash). */
  shareNow: number;
};

export type BasketResult = {
  from: string;
  to: string;
  /** Each day: growth of 100 for the rules, the basket held and the Nifty 50, and how many stocks the rules held. */
  curve: { t: string; rules: number; hold: number; nifty: number | null; held: number }[];
  trades: BasketTrade[];
  rules: Figures;
  hold: Figures;
  nifty: Figures;
  stats: ReturnType<typeof tradeStats> & { timeIn: number; size: number };
  split: SignalResult["split"];
  /** Each stock's slot on the first day, % of the basket: its target. */
  weights: { ticker: string; share: number }[];
  /** Each day the rules' slots were set back to their targets, with the share of the basket moved (one way, %). */
  rebalances: Rebalance[];
  stocks: BasketStockResult[];
};

/** Each day's value of a stock's curve, carried over a day it lacks, and 100 (cash) before its first. */
function onCalendar(days: string[], curve: { t: string; v: number }[]): number[] {
  const out: number[] = [];
  let j = 0;
  let last = 100;
  for (const d of days) {
    while (j < curve.length && curve[j].t <= d) last = curve[j++].v;
    out.push(last);
  }
  return out;
}

/**
 * Slots walked day by day with rebalancing. `by`: each slot's growth of 100 on every day (a one-stock
 * backtest, or the stock held). `start`: each slot's share on the first day (they total 1).
 * `goalAt(i)`: the targets on day i (fixed, or by that day's market caps). A slot moves with its own
 * line; on a rebalance day, after the day's move, every slot is set to its target share of the
 * basket's value. The days are the basket page's (lib/baskets/walk.ts): the first bar of a new month
 * or quarter (newPeriod), or the bar after any slot was more than `band` points off its target.
 * No cost is taken for a rebalance, as on the basket page.
 * Returns the basket's value (100 on the first day), each day's slot shares after any rebalance, and
 * the rebalances.
 */
export function walkSlots(by: number[][], start: number[], goalAt: (i: number) => number[], days: string[], rule: RebalanceRule, band: number): { value: number[]; shares: number[][]; rebalances: Rebalance[] } {
  let v = [...start];
  const value: number[] = [];
  const shares: number[][] = [];
  const rebalances: Rebalance[] = [];
  let drifted = false;
  days.forEach((t, i) => {
    if (i > 0) v = v.map((x, k) => (by[k][i - 1] > 0 ? (x * by[k][i]) / by[k][i - 1] : x));
    const total = v.reduce((a, b) => a + b, 0);
    const goal = goalAt(i);
    const due = i > 0 && (rule === "drift" ? drifted : newPeriod(rule, t, days[i - 1]));
    if (due && total > 0) {
      let moved = 0;
      let count = 0;
      v.forEach((x, k) => {
        const off = Math.abs(goal[k] - x / total);
        moved += off;
        if (off > 1e-6) count++;
      });
      if (count) rebalances.push({ t, turnover: (moved / 2) * 100, trades: count });
      v = goal.map((g) => g * total);
    }
    if (rule === "drift") drifted = total > 0 && v.some((x, k) => Math.abs(x / total - goal[k]) * 100 > band);
    value.push(total * 100);
    shares.push(v.map((x) => (total > 0 ? x / total : 0)));
  });
  return { value, shares, rebalances };
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const weighted = (xs: number[], w: number[]) => xs.reduce((a, x, i) => a + x * w[i], 0);

/**
 * Runs the strategy on each stock and combines the slots. `days`: the trading days of the range (the
 * Nifty 50's), `nifty`: its closes on them. Stocks with too little history for the range are left out.
 */
export function runBasketSignals(
  stocks: { ticker: string; mx: Metrics }[],
  s: Strategy,
  rf: number,
  days: string[],
  nifty: (number | null)[],
  /** Each stock's share of the basket (any scale; missing or none: equal). TodayCaps: today's market caps, moved back to each slot's start. */
  weights?: Map<string, number>,
  /** When the slots are set back to their targets (the basket page's rules). Missing or "never": they are left to move. */
  rebalance: { rule: RebalanceRule; band: number } = { rule: "never", band: 5 },
): BasketResult | null {
  const runs = stocks.map((x) => ({ ticker: x.ticker, r: runSignals(x.mx, s, rf) })).filter((x): x is { ticker: string; r: SignalResult } => x.r != null);
  if (!runs.length || days.length < 3) return null;
  // Market cap: each slot is sized by the stock's cap on its first day in the range (its listing,
  // for one listed later), not today's: today's cap × that close ÷ the latest close (capOn). The
  // held curve runs 100 × close ÷ that first close, so its last value gives the ratio.
  const sizeOf = (x: (typeof runs)[number], w: number) => {
    if (!(weights instanceof TodayCaps)) return w;
    const last = x.r.curve[x.r.curve.length - 1]?.hold;
    return last != null && last > 0 ? capOn(w, 100, last) : w;
  };
  const raw = runs.map((x) => Math.max(0, sizeOf(x, weights?.get(x.ticker) ?? (weights ? 0 : 1))));
  const total = raw.reduce((a, b) => a + b, 0);
  const share = total > 0 ? raw.map((v) => v / total) : runs.map(() => 1 / runs.length);
  const from = days[0];
  const to = days[days.length - 1];
  const rulesBy = runs.map((x) => onCalendar(days, x.r.curve.map((p) => ({ t: p.t, v: p.rules }))));
  const holdBy = runs.map((x) => onCalendar(days, x.r.curve.map((p) => ({ t: p.t, v: p.hold }))));
  // In a trade on a day: from the close it was bought at up to (not including) the close it was sold at.
  const inBy = runs.map((x) => days.map((d) => x.r.trades.some((t) => t.entryT <= d && (t.exitT == null || d < t.exitT))));
  const n0 = nifty[0];
  // Rebalanced: the targets on a day are the first-day shares, or by market cap the caps of that
  // day (each slot's first-day cap moved by the stock's price since, as the basket page's walk does).
  const walked =
    rebalance.rule === "never"
      ? null
      : (() => {
          const caps = weights instanceof TodayCaps && total > 0;
          const goalAt = (i: number) => {
            if (!caps) return share;
            const cap = raw.map((w, k) => (w * holdBy[k][i]) / 100);
            const sum = cap.reduce((a, b) => a + b, 0);
            return sum > 0 ? cap.map((v) => v / sum) : share;
          };
          return { rules: walkSlots(rulesBy, share, goalAt, days, rebalance.rule, rebalance.band), hold: walkSlots(holdBy, share, goalAt, days, rebalance.rule, rebalance.band) };
        })();
  const curve = days.map((t, i) => ({
    t,
    rules: walked ? walked.rules.value[i] : weighted(rulesBy.map((v) => v[i]), share),
    hold: walked ? walked.hold.value[i] : weighted(holdBy.map((v) => v[i]), share),
    nifty: n0 != null && nifty[i] != null ? (100 * (nifty[i] as number)) / n0 : null,
    held: inBy.filter((v) => v[i]).length,
  }));
  // Left alone, a slot's share on the last day is its first-day share grown by its own line.
  const endValue = curve[curve.length - 1].rules;
  const trades: BasketTrade[] = runs.flatMap((x) => x.r.trades.map((t) => ({ ...t, ticker: x.ticker }))).sort((a, b) => a.entryT.localeCompare(b.entryT));
  const closed = trades.filter((t) => t.exitT);
  const cut = Math.min(curve.length - 1, Math.max(1, Math.floor(curve.length * SPLIT_AT)));
  const part = (a: number, b: number, ts: Trade[]) => splitPart(curve.slice(a, b + 1).map((p) => p.rules), days.slice(a, b + 1), ts, rf);
  const niftyVals = curve.map((p) => p.nifty);
  return {
    from,
    to,
    curve,
    trades,
    rules: figures(curve.map((p) => p.rules), days, rf),
    hold: figures(curve.map((p) => p.hold), days, rf),
    nifty: niftyVals.every((v) => v != null) ? figures(niftyVals as number[], days, rf) : { cagr: null, maxDd: null, sharpe: null, sortino: null },
    // Time invested: the share of the basket's money in stocks, day by day, on average.
    // (Rebalanced: by each slot's share on the day; left alone: by its first-day share.)
    stats: { ...tradeStats(closed), timeIn: mean(days.map((_, i) => weighted(inBy.map((v) => (v[i] ? 1 : 0)), walked ? walked.rules.shares[i] : share))) * 100, size: runs.length },
    split: {
      at: days[cut],
      first: part(0, cut, closed.filter((x) => x.entryT < days[cut])),
      last: part(cut, curve.length - 1, closed.filter((x) => x.entryT >= days[cut])),
    },
    weights: runs.map((x, k) => ({ ticker: x.ticker, share: share[k] * 100 })),
    rebalances: walked?.rules.rebalances ?? [],
    stocks: runs.map((x, k) => {
      const st = tradeStats(x.r.trades.filter((t) => t.exitT));
      const rv = rulesBy[k], hv = holdBy[k];
      return {
        ticker: x.ticker,
        closed: st.closed,
        winRate: st.winRate,
        rulesRet: rv[rv.length - 1] - 100,
        holdRet: hv[hv.length - 1] - 100,
        timeIn: (inBy[k].filter(Boolean).length / days.length) * 100,
        in: x.r.now.in,
        pending: x.r.pending,
        pendingReason: x.r.pendingReason,
        since: x.r.now.since,
        openRet: x.r.now.ret,
        shareNow: (walked ? walked.rules.shares[days.length - 1][k] : endValue > 0 ? (share[k] * rv[rv.length - 1]) / endValue : share[k]) * 100,
      };
    }),
  };
}
