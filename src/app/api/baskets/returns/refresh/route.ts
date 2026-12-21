// The stored period figures' daily rebuild (src/lib/baskets/basket-returns.ts): Vercel Cron calls
// this each weekday at 17:00 IST (vercel.json, after the price store's top-up, 16:15-16:41) and again
// at 20:00 as the backup, after the top-up's backup slots (19:30-19:56),
// to work out every industry basket's figures for the Baskets page's period menu, then to fill the
// day's rule-based baskets (their price histories and lists) before the first visitor. By hand:
// scripts/refresh-basket-returns.ts.
//
// It first waits (up to a minute) while a price top-up chunk is still running, then goes ahead either
// way; unfinished prices, a basket left out or the warm-up failing answer 503 with the same JSON
// (src/lib/ops/cron-status.ts), so the cron log shows the day's figures as degraded.
//
// Same guard as the other crons (CRON_SECRET; refused without it, so local dev never writes).
// BASKET_RETURNS_AUTO_REFRESH=0 turns it off. Crons run on production deployments only.
import { cronAuthorized } from "@/lib/cron-auth";
import { withoutVisitRefresh } from "@/lib/financials/auto";
import { prisma } from "@/lib/prisma";
import { ensureFinancials } from "@/lib/financials/load";
import { refreshBasketReturns } from "@/lib/baskets/basket-returns";
import { warmIdeas } from "@/lib/baskets/ideas-data";
import { waitForPrices } from "@/lib/prices/run-status";
import { basketsDegraded, cronJson } from "@/lib/ops/cron-status";

export const maxDuration = 300;
const BUDGET_MS = 240_000;
// What's left of the run after the figures warms the rule-based baskets' price histories.
const WARM_UNTIL_MS = 285_000;
// Longest wait for a running price top-up (out of the figures' budget).
const PRICES_WAIT_MS = 60_000;

// The work runs with the financials visit trigger off (src/lib/financials/auto.ts withoutVisitRefresh):
// a chunk queued at the end of this call would be cut off by the time limit and its lease would hold
// up the visit-triggered ones.
export function GET(request: Request) {
  return withoutVisitRefresh(() => handle(request));
}

async function handle(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.BASKET_RETURNS_AUTO_REFRESH === "0") return Response.json({ status: "disabled" });
  try {
    // The baskets' stocks come from the content, which reads the company table.
    const start = Date.now();
    const prices = await waitForPrices(prisma, start + PRICES_WAIT_MS);
    await ensureFinancials({ scheduleRefresh: false });
    const returns = await refreshBasketReturns(prisma, { deadline: start + BUDGET_MS });
    // The day's rule-based baskets, built here so the first visitor doesn't wait on ~700 histories.
    const ideas = await warmIdeas(start + WARM_UNTIL_MS).catch((e: unknown) => {
      console.error("basket ideas warm-up (cron): failed", e);
      return null;
    });
    return cronJson({ ...returns, ideas, prices }, basketsDegraded(prices, returns, ideas));
  } catch (e) {
    console.error("basket returns refresh (cron): failed", e);
    return Response.json({ error: "refresh failed" }, { status: 500 });
  }
}
