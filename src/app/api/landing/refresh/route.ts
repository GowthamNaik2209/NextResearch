// The landing page's per-stock figures (movers, the watchlist strip;
// src/lib/landing/market-data.ts): Vercel Cron calls this each weekday (vercel.json, 17:15 IST,
// after the price store's top-up and its price figures, and 20:15 as the backup, after the evening
// re-read rewrote them) to check the day's figures are in and
// rebuild the cached landing page with them. The figures themselves come with the company table (its
// price figures, f.priceRet), so this ranks them in memory: nothing is read per stock.
//
// Same guard as the other crons (CRON_SECRET; refused without it, so local dev never runs it).
// It first waits (up to a minute) while a price top-up chunk is still running, then goes ahead either
// way; unfinished prices or no 1D figures to rank answer 503 with the same JSON
// (src/lib/ops/cron-status.ts).
//
// LANDING_AUTO_REFRESH=0 turns it off. Crons run on production deployments only.
import { revalidatePath } from "next/cache";
import { cronAuthorized } from "@/lib/cron-auth";
import { withoutVisitRefresh } from "@/lib/financials/auto";
import { prisma } from "@/lib/prisma";
import { warmMarketStocks } from "@/lib/landing/market-data";
import { waitForPrices } from "@/lib/prices/run-status";
import { cronJson, landingDegraded } from "@/lib/ops/cron-status";

export const maxDuration = 300;
// Longest wait for a running price top-up.
const PRICES_WAIT_MS = 60_000;

// The work runs with the financials visit trigger off (src/lib/financials/auto.ts withoutVisitRefresh):
// a chunk queued at the end of this call would be cut off by the time limit and its lease would hold
// up the visit-triggered ones.
export function GET(request: Request) {
  return withoutVisitRefresh(() => handle(request));
}

async function handle(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.LANDING_AUTO_REFRESH === "0") return Response.json({ status: "disabled" });
  try {
    const start = Date.now();
    const prices = await waitForPrices(prisma, start + PRICES_WAIT_MS);
    const warm = await warmMarketStocks();
    // The landing page is cached for 15 minutes: one rebuilt before the day's figures were in would
    // keep yesterday's movers (or "updating") until then, so the next visit rebuilds it with them.
    if (warm.done) revalidatePath("/");
    return cronJson({ ...warm, prices }, landingDegraded(prices, warm));
  } catch (e) {
    console.error("landing refresh (cron): failed", e);
    return Response.json({ error: "refresh failed" }, { status: 500 });
  }
}
