// Backtest of a basket over a chart range: bought once on the first day at the target weights
// and held (not rebalanced), so each stock's share drifts with its price - what an investor who
// bought the basket that day would hold now. Price change only: dividends are not added back.
// Pure (no fetching), so it is unit-tested on its own.
import { basketStart, isLate, walkShares, walkStart } from "./walk";
import { median } from "@/lib/math";

export type PricePoint = { t: string; c: number };

export type BacktestHolding = {
  ticker: string;
  /** Share of the basket on the first day (0-1). */
  weight: number;
  /** Share of the basket on the last day, after the price moves (0-1). */
  endWeight: number;
  /** The stock's own price change over the period, % */
  ret: number;
  /** Percentage points of the basket's return this stock accounts for (they sum to the basket's return). */
  contribution: number;
  /** Set when the stock joined after the first day (its start date, see BacktestInput.from): the day it was bought. */
  joined?: string;
};

/** Left out: no prices, listed mid-period ("late"), or set to 0% in a custom weighting ("zero"). A late
 * stock carries its own return since its first bar (`ret`, %), shown on its row though the basket leaves it out. */
export type BacktestExcluded = { ticker: string; reason: "no-data" | "late" | "zero"; from?: string; ret?: number };

export type BacktestResult = {
  /** Basket value, 100 on the first day. */
  points: PricePoint[];
  holdings: BacktestHolding[];
  excluded: BacktestExcluded[];
};

/**
 * How much later than the earliest line a line may start and still count as there from day one.
 * Weekly bars (3Y and longer) can start up to a week after a daily-range one, so they get more.
 * The backtest, the chart and the return cards all use this, so they agree on who is "late".
 */
export const slackDaysFor = (range: string) => (range === "3Y" || range === "5Y" || range === "MAX" ? 35 : 10);

/**
 * `from`: the stock's own start date (an ISO day). Bars before it are ignored, and when it falls
 * after the basket's first day the stock joins the basket on its first bar from then (see
 * JoinOptions) instead of being left out.
 */
export type BacktestInput = { ticker: string; weight: number; points: PricePoint[] | null; from?: string };
export type HeldInput = { ticker: string; weight: number; points: PricePoint[]; from?: string };

/**
 * `joinLate`: a stock whose history starts after the basket's first day (listed during the period)
 * joins on its first bar, as if its start date were its listing day, rather than being left out.
 *
 * How a stock joins (the same for every weighting and rebalancing rule): its target share of the
 * basket is set aside on the first day and waits in cash (earning nothing) until its first bar,
 * when it buys the stock at that close. The other stocks aren't touched, so the targets total 100%,
 * each stock's return runs from the day it joined, and in a basket never rebalanced each one adds
 * exactly its target share times that return (the points still sum to the basket's return).
 * `calendar`: the range's trading days (the Nifty 50's), so the basket begins with the range and
 * every line, chart and statistic beside it is measured from the same first day.
 * `capWeights`: the weights are today's market caps (basketWeights "mcap"). Each is moved back to
 * the stock's first bar (capOn: the basket's first day, or the day a late stock joins), so the
 * basket is bought at the caps of that day rather than today's, and a rebalance resets each stock
 * to its cap on the rebalance day (walkShares).
 */
export type JoinOptions = { joinLate?: boolean; calendar?: string[]; capWeights?: boolean };

const usable = (x: number | null | undefined): x is number => x != null && Number.isFinite(x) && x > 0;

/**
 * A market cap on an earlier day from today's: today's cap × that day's close ÷ the latest close,
 * the share count held constant (splits and new issues ignored), as pe-context.ts works out past
 * P/Es. Weighting a backtest by today's caps would look ahead: a stock that tripled would be bought
 * on day one at the size it only reached later. Without a usable close on either day, today's cap
 * stands.
 */
export function capOn(capToday: number, closeThen: number | null | undefined, closeLatest: number | null | undefined): number {
  return usable(closeThen) && usable(closeLatest) ? (capToday * closeThen) / closeLatest : capToday;
}

/**
 * The stocks a backtest holds, and the rest with the reason: no price data, or a history that
 * starts more than `slackDays` after the earliest one (listed mid-period), unless that stock joins
 * late (a start date of its own, or `joinLate`), when it is held from its first bar.
 */
export function splitHeld(input: BacktestInput[], slackDays: number, opts: JoinOptions = {}): { held: HeldInput[]; excluded: BacktestExcluded[] } {
  const excluded: BacktestExcluded[] = [];
  const trimmed = input.map((s) => (s.from && s.points ? { ...s, points: s.points.filter((p) => p.t >= s.from!) } : s));
  const withData = trimmed.filter((s) => {
    const ok = !!s.points && s.points.length > 1 && s.weight > 0;
    if (!ok) excluded.push({ ticker: s.ticker, reason: s.weight === 0 && s.points && s.points.length > 1 ? "zero" : "no-data" });
    return ok;
  }) as HeldInput[];
  if (!withData.length) return { held: [], excluded };
  const start = basketStart(withData);
  const held = withData.filter((s) => {
    const out = isLate(s, start, slackDays) && !(opts.joinLate || s.from);
    if (out) excluded.push({ ticker: s.ticker, reason: "late", from: s.points[0].t, ret: (s.points[s.points.length - 1].c / s.points[0].c - 1) * 100 });
    return !out;
  });
  // Market cap: each stock's cap on its own first bar (its closes are trimmed to its start date
  // above), so a stock bought on day one is sized by that day's cap and a late one by its cap when
  // it joins.
  if (opts.capWeights) return { held: held.map((s) => ({ ...s, weight: capOn(s.weight, s.points[0].c, s.points[s.points.length - 1].c) })), excluded };
  return { held, excluded };
}

/** Whether any held stock joins after the first day (so the backtest needs the joining walk). */
export function hasJoiners(held: HeldInput[], slackDays: number, calendar: string[] = []): boolean {
  if (!held.length) return false;
  const start = walkStart(held, calendar);
  return held.some((s) => isLate(s, start, slackDays));
}

/**
 * @param input each stock's target weight (any positive scale) and its closes, oldest first
 * @param slackDays a stock whose history starts more than this long after the earliest one
 *   (listed mid-period) can't have been bought on day one, so it is left out and reported (or,
 *   with a start date of its own or `opts.joinLate`, joins on its first bar: see JoinOptions)
 */
export function runBacktest(input: BacktestInput[], slackDays: number, opts: JoinOptions = {}): BacktestResult {
  const { held, excluded } = splitHeld(input, slackDays, opts);
  if (!held.length) return { points: [], holdings: [], excluded };
  // Stocks joining mid-period: the share-based walk (walk.ts, shared with the rebalanced backtest)
  // buys each on its first bar. Without them this simpler walk is kept, so every figure it has
  // always produced is unchanged.
  const calendar = opts.joinLate ? (opts.calendar ?? []) : [];
  if (hasJoiners(held, slackDays, calendar)) {
    const { points, holdings } = walkShares(held, slackDays, "never", 5, calendar);
    return { points, holdings, excluded };
  }
  const total = held.reduce((n, s) => n + s.weight, 0);

  // Walk the union of trading dates, carrying each stock's last close forward over days it has
  // no bar (a holiday on one exchange, a suspended day). Before a stock's first bar (a few days'
  // slack at most) it counts at its first close, i.e. flat.
  const dates = [...new Set(held.flatMap((s) => s.points.map((p) => p.t)))].sort();
  const cursor = held.map(() => 0);
  const base = held.map((s) => s.points[0].c);
  const points: PricePoint[] = [];
  let lastRel: number[] = held.map(() => 1);
  for (const t of dates) {
    let value = 0;
    lastRel = held.map((s, i) => {
      while (cursor[i] + 1 < s.points.length && s.points[cursor[i] + 1].t <= t) cursor[i]++;
      const rel = s.points[cursor[i]].c / base[i];
      value += (s.weight / total) * rel;
      return rel;
    });
    points.push({ t, c: value * 100 });
  }

  const endValue = points[points.length - 1].c / 100;
  const holdings = held.map((s, i) => {
    const w = s.weight / total;
    return {
      ticker: s.ticker,
      weight: w,
      endWeight: (w * lastRel[i]) / endValue,
      ret: (lastRel[i] - 1) * 100,
      contribution: w * (lastRel[i] - 1) * 100,
    };
  });
  return { points, holdings, excluded };
}

/**
 * Today's market caps as weights (any scale), the one market-cap weighting the baskets, their
 * rebalanced backtests (rebalance.ts targetWeights) and the signal baskets (signals/weighting.ts
 * slotWeights) share. A stock without a cap stands in at the median of the others' (lib/math.ts);
 * with none known, every stock weighs the same. A backtest moves each back to the day it is bought
 * (capOn), so this is never a look-ahead.
 */
export function todayCapWeights(stocks: { ticker: string; mcapCr: number | null }[]): Map<string, number> {
  const stand = median(stocks.map((s) => s.mcapCr).filter((v): v is number => v != null && v > 0)) ?? 1;
  return new Map(stocks.map((s) => [s.ticker, s.mcapCr && s.mcapCr > 0 ? s.mcapCr : stand]));
}

/**
 * Weights for a basket: equal, or by today's market cap (todayCapWeights).
 * Today's caps are right for what is held from today (projections, the custom weights' "Reset to
 * market cap"); a backtest passes them with `capWeights` so they are moved back to its first day.
 */
export function basketWeights(stocks: { ticker: string; mcapCr: number | null }[], scheme: "equal" | "mcap"): Map<string, number> {
  if (scheme === "equal") return new Map(stocks.map((s) => [s.ticker, 1]));
  return todayCapWeights(stocks);
}
