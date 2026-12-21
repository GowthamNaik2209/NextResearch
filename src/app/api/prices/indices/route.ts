// The indices' close, ahead of the stocks: Vercel Cron calls this each weekday at 15:45, 15:55 and
// 16:05 IST (vercel.json), a quarter of an hour after NSE's close, to store the day's bar for every
// benchmark (the Nifty 50 first, then the sector and broad indices, Sensex) in the price store. The
// stocks follow in the top-up at 16:15 (src/app/api/prices/refresh), which also writes the day's
// price figures; this call writes none, so the figures never mix the index's new close with the
// stocks' old one.
//
// It is the same top-up (src/lib/prices/refresh.ts runPriceChunk) over the benchmarks only, so it
// never marks the day's run finished: the full top-up still goes through every stock. Once the bars
// are in, the store's shared copy is expired (charts, the explorer's index lines) and the landing page
// is marked for a rebuild, so its Market pulse and Indices tab move to the day's close (they run to
// the Nifty 50's last stored close, src/lib/landing/market-data.ts) while the movers and the heatmap
// wait for the evening's figures.
//
// Answers 503 (same JSON) when Yahoo refused us, or when the Nifty 50 still lacks the day's bar from
// the last slot on (src/lib/ops/cron-status.ts). Same guard as the other crons (CRON_SECRET; refused
// without it, so local dev never writes); PRICES_AUTO_REFRESH=0 turns it off with the top-up.
import { revalidatePath, revalidateTag } from "next/cache";
import { cronAuthorized } from "@/lib/cron-auth";
import { withoutVisitRefresh } from "@/lib/financials/auto";
import { ensureFinancials } from "@/lib/financials/load";
import { prisma } from "@/lib/prisma";
import { runPriceChunk, storeKeys } from "@/lib/prices/refresh";
import { runChunkLoop } from "@/lib/prices/top-up-loop";
import { pricesReady } from "@/lib/prices/run-status";
import { PRICES_TAG } from "@/lib/prices/store";
import { cronJson, indexTopUpDegraded } from "@/lib/ops/cron-status";

export const maxDuration = 300;
// A deep index's weekly whole re-read (from 2000) is the slowest series, ~40 s; the rest are seconds.
const TOTAL_MS = 230_000;
const CHUNK_MS = 75_000;
const MIN_CHUNK_MS = 15_000;

// With the financials visit trigger off, as the top-up (src/app/api/prices/refresh).
export function GET(request: Request) {
  return withoutVisitRefresh(() => handle(request));
}

async function handle(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.PRICES_AUTO_REFRESH === "0") return Response.json({ status: "disabled" });
  const startedAt = Date.now();
  try {
    // The store's list of series comes from the content, which reads the company table.
    await ensureFinancials({ scheduleRefresh: false });
    const only = storeKeys()
      .filter((k) => k.benchmark)
      .map((k) => k.key);
    let wrote = false;
    const result = await runChunkLoop((budgetMs) => runPriceChunk(prisma, { budgetMs, only }), {
      totalMs: TOTAL_MS,
      chunkMs: CHUNK_MS,
      minChunkMs: MIN_CHUNK_MS,
      startedAt,
      afterChunk: (r) => {
        if ("done" in r) {
          wrote = true;
          revalidateTag(PRICES_TAG, { expire: 0 });
        }
      },
    });
    const ready = await pricesReady(prisma);
    // The landing page is cached for 15 minutes: the next visit rebuilds it with the day's index close.
    if (wrote && ready.indexCurrent) revalidatePath("/");
    return cronJson({ ...result, indices: only.length, indexCurrent: ready.indexCurrent, day: ready.day }, indexTopUpDegraded(result, ready, Date.now()));
  } catch (e) {
    console.error("prices indices (cron): chunk failed", e);
    return Response.json({ error: "refresh failed" }, { status: 500 });
  }
}
