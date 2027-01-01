import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { basketStock } from "@/lib/baskets/industry";
import { MARKET } from "@/lib/baskets/projection";
import { ensureFinancials } from "@/lib/financials/load";
import { PanelPending, loadStock } from "@/lib/signals/data";
import { basketAnswer } from "@/lib/signals/answer";
import { accessOf } from "@/lib/plan";
import { proNeeded } from "@/lib/plans";
import { StoreUnreadable } from "@/lib/prices/store";
import { METRIC_BY_ID } from "@/lib/signals/metrics";
import { runSignals } from "@/lib/signals/engine";
import { readingsNow } from "@/lib/signals/readings";
import { parseStrategy, strategyMetrics, tidyStrategy } from "@/lib/signals/strategy";
import { isMixTarget } from "@/lib/mix/mix";
import { isScope, resolveMixTarget, resolveTarget } from "@/lib/signals/targets";

// POST /api/signals { scope, target, strategy } — signed-in only (docs/SIGNALS.md): a rule backtest
// on one covered stock (scope "stock", target its ticker) or a basket (scope "basket", target
// "industry:<slug>", one of the user's own basket ids, or a mix of several picks, "mix:<picks>"), over the price store. A stock comes with
// every indicator's reading on its last close; a basket with each stock's key readings (the heatmap),
// its slots sized and rebalanced as the strategy asks, else at the basket's saved weighting and never
// rebalanced (lib/signals/answer.ts).
// Per user and per strategy, so never cached. `ticker` alone still means one stock.
const NO_STORE = { "Cache-Control": "private, no-store" };
// A new server instance reads every stock of a basket (up to 75) from the price store, or builds the
// covered-stock panel: a 28-stock basket took ~37 s cold on staging, so the brief's 300 s, not 60.
export const maxDuration = 300;

const fail = (status: number, error: string, more: object = {}) => NextResponse.json({ error, ...more }, { status, headers: NO_STORE });

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail(401, "Sign in to use the strategy tester");
  if (!(await accessOf(user.id)).pro) return fail(403, proNeeded("The strategy tester is"));
  const body = (await req.json().catch(() => null)) as { scope?: unknown; target?: unknown; ticker?: unknown; strategy?: unknown } | null;
  await ensureFinancials();
  const scope = isScope(body?.scope) ? body.scope : "stock";
  const raw = typeof body?.target === "string" ? body.target : typeof body?.ticker === "string" ? body.ticker : "";
  // A mix says what is wrong with it (too many stocks, nothing left in it), and what each pick is.
  let mix: Awaited<ReturnType<typeof resolveMixTarget>> | null = null;
  if (scope === "basket" && isMixTarget(raw)) {
    mix = await resolveMixTarget(raw, user.id).catch(() => null);
    if (!mix) return fail(503, "Your baskets or watchlist couldn't be read right now. Try again shortly.");
    if ("error" in mix) return fail(422, mix.error, { picks: mix.picks });
  }
  const target = mix ?? (raw ? await resolveTarget(scope, raw, user.id).catch(() => null) : null);
  if (!target) return fail(404, scope === "stock" ? "Pick a covered stock" : "Pick one of your baskets or an industry");
  const parsed = parseStrategy(body?.strategy);
  if (!parsed.ok) return fail(400, parsed.error);
  const used = strategyMetrics(parsed.strategy);
  const needPanel = used.some((id) => METRIC_BY_ID.get(id)?.needs?.includes("panel"));
  try {
    if (scope === "stock") {
      const ticker = target.tickers[0];
      const data = await loadStock(ticker, needPanel);
      if (!data) return fail(503, "Prices for this stock couldn't load right now. Try again shortly.");
      const { mx } = data;
      for (const id of used) {
        const why = mx.unavailable(id);
        if (why) return fail(400, `${METRIC_BY_ID.get(id)?.label ?? id} ${why}`);
      }
      if (parsed.strategy.stops.atr && mx.unavailable("atrPct")) return fail(400, `The ATR stop ${mx.unavailable("atrPct")}`);
      const result = runSignals(mx, tidyStrategy(parsed.strategy, "stock"), MARKET.rf);
      if (!result) return fail(422, "Not enough price history in this range");
      return NextResponse.json(
        { kind: "stock", scope, target: target.target, name: target.name, ticker, lastDay: data.lastDay, gaps: mx.ctx.gaps, result, readings: readingsNow(mx, basketStock(ticker)?.trend) },
        { headers: NO_STORE },
      );
    }
    const got = await basketAnswer(target, parsed.strategy);
    if (!got.ok) return fail(got.status, got.error);
    return NextResponse.json(mix ? { ...got.body, picks: mix.picks } : got.body, { headers: NO_STORE });
  } catch (e) {
    if (e instanceof PanelPending) return fail(503, "Trend percentile and RS vs industry rank every covered stock, and that comparison is still loading. Run again in a minute.");
    // The price store couldn't be read just now (a slow query, or a minute's pause after one).
    if (e instanceof StoreUnreadable) return fail(503, "Prices couldn't load right now. Try again shortly.");
    console.error(`signals: ${scope} ${raw} failed`, e);
    return fail(500, "The backtest couldn't run right now. Try again shortly.");
  }
}
