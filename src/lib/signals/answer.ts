// A basket's backtest as the Strategy tester's API answers it (docs/SIGNALS.md section 4b): every
// stock's rules run, the slots sized and rebalanced as the strategy asks (else at the basket's saved
// weighting, never rebalanced), with each stock's key readings for the heatmap. Server only: it
// reads the price store. Throws PanelPending or StoreUnreadable for the route to word.
import { basketStock } from "@/lib/baskets/industry";
import type { MixPick } from "@/lib/mix/note";
import { MARKET } from "@/lib/baskets/projection";
import { loadBasket } from "./data";
import { METRIC_BY_ID } from "./metrics";
import { rangeStart } from "./engine";
import { runBasketSignals, type BasketResult } from "./basket";
import { HEAT_IDS, readingsNow, type Reading } from "./readings";
import { rebalanceOf, strategyMetrics, type Strategy } from "./strategy";
import type { Target } from "./targets";
import { pickWeighting, slotWeights, type SignalWeighting } from "./weighting";
import type { RebalanceRule } from "@/lib/baskets/strategy";

export type BasketAnswer = {
  kind: "basket";
  scope: "basket";
  target: string;
  name: string;
  lastDay: string;
  /** The weighting the slots were sized by, and the basket's saved one. */
  weighting: SignalWeighting["scheme"];
  savedWeighting: SignalWeighting["scheme"];
  rebalance: { rule: RebalanceRule; band: number };
  result: BasketResult;
  heat: { ticker: string; readings: Reading[] }[];
  skipped: { ticker: string; why: string }[];
  missing: string[];
  /** A mix: what each of its picks turned out to be (the route adds it). */
  picks?: MixPick[];
};

export async function basketAnswer(target: Target, strategy: Strategy): Promise<{ ok: true; body: BasketAnswer } | { ok: false; status: number; error: string }> {
  const used = strategyMetrics(strategy);
  const needPanel = used.some((id) => METRIC_BY_ID.get(id)?.needs?.includes("panel"));
  const data = await loadBasket(target.tickers, needPanel);
  if (!data || !data.stocks.length) return { ok: false, status: 503, error: "Prices for this basket couldn't load right now. Try again shortly." };
  // A stock that can't give an indicator the rules use (no high/low) sits the backtest out, and is named.
  const skipped: { ticker: string; why: string }[] = [];
  const usable = data.stocks.filter(({ ticker, mx }) => {
    const id = used.find((x) => mx.unavailable(x)) ?? (strategy.stops.atr && mx.unavailable("atrPct") ? "atrPct" : null);
    if (id) skipped.push({ ticker, why: `${METRIC_BY_ID.get(id)?.label ?? id} ${mx.unavailable(id)}` });
    return !id;
  });
  const days = data.nifty.map((p) => p.t);
  const from = rangeStart(days, strategy.range);
  const weighting = pickWeighting(target.weighting, strategy.weighting);
  const rebalance = rebalanceOf(strategy);
  const weights = slotWeights(usable.map(({ ticker }) => ({ ticker, mcapCr: basketStock(ticker)?.mcapCr ?? null })), weighting);
  const result = runBasketSignals(usable, strategy, MARKET.rf, days.slice(from), data.nifty.slice(from).map((p) => p.c), weights ?? undefined, rebalance);
  if (!result) return { ok: false, status: 422, error: "Not enough price history in this range" };
  const heat = usable.map(({ ticker, mx }) => ({ ticker, readings: readingsNow(mx, basketStock(ticker)?.trend, HEAT_IDS) }));
  return {
    ok: true,
    body: { kind: "basket", scope: "basket", target: target.target, name: target.name, lastDay: result.to, weighting: weighting.scheme, savedWeighting: target.weighting.scheme, rebalance, result, heat, skipped, missing: data.missing },
  };
}
