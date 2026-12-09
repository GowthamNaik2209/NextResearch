// The price store's daily top-up (src/lib/prices/refresh.ts): Vercel Cron calls this each weekday
// evening at 19:30, 19:40 and 19:50 IST (vercel.json, after the company figures' run) to add the
// trading day's bars for every mapped stock and benchmark, indices first. Each call runs chunk after
// chunk (src/lib/prices/top-up-loop.ts) for up to ~4 minutes; the later slots finish whatever the
// first left and exit at once ("up-to-date") when the day's PriceRun is finished. A series none of
// them reaches waits for the next day's run, which fetches every day it missed. The first fill (five
// years of every series) is scripts/refresh-prices.ts, by hand.
//
// Once the day's bars are all in, the same call writes every series' price figures to that day
// (src/lib/prices/figures-refresh.ts), which every page's returns and 52-week ranges read. Two more
// slots, 19:56 and 20:35 IST, find the day's bars done and spend their whole time on the figures: a
// day finished late in the 19:50 slot has too little time left to write them there, and without them
// every figure would stay on the day before until the next trading evening.
//
// Answers 503 (same JSON) when Yahoo refused us, when the figures couldn't be written, when the Nifty 50 still lacks the day's bar, or when
// the day is still not done after the last slot (src/lib/ops/cron-status.ts); the jobs after it
// (src/lib/prices/run-status.ts) then report degraded too.
//
// Same guard as the financials cron (CRON_SECRET; refused without it, so local dev never writes).
// PRICES_AUTO_REFRESH=0 turns it off. Crons run on production deployments only.
import { cronAuthorized } from "@/lib/cron-auth";
import { FINANCIALS_TAG, withoutVisitRefresh } from "@/lib/financials/auto";
import { refreshPriceFigures, type FiguresResult } from "@/lib/prices/figures-refresh";
import { prisma } from "@/lib/prisma";
import { ensureFinancials } from "@/lib/financials/load";
import { runPriceChunk } from "@/lib/prices/refresh";
import { runChunkLoop } from "@/lib/prices/top-up-loop";
import { pricesReady } from "@/lib/prices/run-status";
import { PRICES_TAG } from "@/lib/prices/store";
import { cronJson, priceTopUpDegraded } from "@/lib/ops/cron-status";
import { revalidateTag } from "next/cache";

export const maxDuration = 300;
// No chunk starts after 230 s: a series already started (a deep one's whole history and its write can
// take ~40 s) and the recount still fit in the function's 300.
const TOTAL_MS = 230_000;
const CHUNK_MS = 75_000;
const MIN_CHUNK_MS = 15_000;
// The price figures (src/lib/prices/figures-refresh.ts, ~20-40 s for every series) start only before
// this, so they and their write fit in the function's 300 s.
const FIGURES_UNTIL_MS = 250_000;

/** The day's price figures, written once the day's bars are in; the company table is then re-read with them. Never throws. */
async function writeFigures(deadline: number): Promise<FiguresResult | { status: "failed" }> {
  try {
    const r = await refreshPriceFigures(prisma, { deadline });
    if (r.status === "written") revalidateTag(FINANCIALS_TAG, { expire: 0 });
    return r;
  } catch (e) {
    console.error("price figures (cron): failed", e);
    return { status: "failed" };
  }
}
const figuresDegraded = (f: { status: string } | null) => !!f && f.status !== "written" && f.status !== "up-to-date";

// The work runs with the financials visit trigger off (src/lib/financials/auto.ts withoutVisitRefresh):
// a chunk queued at the end of this call would be cut off by the time limit and its lease would hold
// up the visit-triggered ones.
export function GET(request: Request) {
  return withoutVisitRefresh(() => handle(request));
}

async function handle(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.PRICES_AUTO_REFRESH === "0") return Response.json({ status: "disabled" });
  const startedAt = Date.now();
  try {
    // A later slot on a day already done (with the Nifty 50's bar) stops here, before loading the
    // company table.
    const before = await pricesReady(prisma);
    if (before.state === "finished" && before.indexCurrent) {
      // The day's figures, if an earlier slot ran out of time before writing them.
      const figures = await writeFigures(startedAt + TOTAL_MS);
      return cronJson({ status: "up-to-date", ready: before, figures }, figuresDegraded(figures));
    }
    // The list of stocks comes from the content, which reads the company table.
    await ensureFinancials({ scheduleRefresh: false });
    const result = await runChunkLoop((budgetMs) => runPriceChunk(prisma, { budgetMs }), {
      totalMs: TOTAL_MS,
      chunkMs: CHUNK_MS,
      minChunkMs: MIN_CHUNK_MS,
      startedAt,
      // New bars written: readers' shared copy of the store (src/lib/prices/store.ts) is out of date.
      afterChunk: (r) => {
        if ("done" in r) revalidateTag(PRICES_TAG, { expire: 0 });
      },
    });
    const ready = await pricesReady(prisma);
    // The day done: every series' price figures to it, at once, before the baskets (20:00 IST) and
    // landing (20:15) jobs read them.
    const figures = ready.state === "finished" && ready.indexCurrent ? await writeFigures(startedAt + FIGURES_UNTIL_MS) : null;
    return cronJson({ ...result, ready, figures }, priceTopUpDegraded(result, ready, Date.now()) || figuresDegraded(figures));
  } catch (e) {
    console.error("prices refresh (cron): chunk failed", e);
    return Response.json({ error: "refresh failed" }, { status: 500 });
  }
}
