// How a basket's money is split across its stocks' slots in a signal backtest (docs/SIGNALS.md
// section 4b): equal, by market cap, or the user's own % (custom), as saved with the basket
// (targets.ts reads it). Pure, so the API, the nightly check and the tests share it.
import { todayCapWeights } from "@/lib/baskets/backtest";

export type SignalWeighting = { scheme: "equal" | "mcap" | "custom"; weights?: Record<string, number> };

export const EQUAL: SignalWeighting = { scheme: "equal" };

/**
 * The weighting a backtest runs at: the one picked on the tester, else the basket's saved one.
 * Custom is the basket's own %, so it can only be picked for a basket saved with them.
 */
export function pickWeighting(saved: SignalWeighting, asked?: SignalWeighting["scheme"]): SignalWeighting {
  if (!asked || asked === saved.scheme || asked === "custom") return saved;
  return { scheme: asked };
}

export const WEIGHTING_LABEL: Record<SignalWeighting["scheme"], string> = { equal: "Equal", mcap: "Market cap", custom: "Your own %" };

/**
 * Today's market caps as slot weights. runBasketSignals moves each back to the day its slot starts
 * (capOn), so a stock that rose over the range isn't sized at the cap it only reached later; the
 * type is how it tells them from custom %, which are used as they are.
 */
export class TodayCaps extends Map<string, number> {}

/**
 * Each stock's share (any scale) under a weighting. Market cap: today's caps (TodayCaps), the basket
 * pages' own (baskets/backtest.ts todayCapWeights: a stock without one takes the median). Custom: a
 * stock without a % gets none.
 * Null: equal.
 */
export function slotWeights(stocks: { ticker: string; mcapCr: number | null }[], x: SignalWeighting): Map<string, number> | null {
  if (x.scheme === "custom" && x.weights) return new Map(stocks.map((s) => [s.ticker, x.weights![s.ticker] ?? 0]));
  if (x.scheme !== "mcap") return null;
  return new TodayCaps(todayCapWeights(stocks));
}
