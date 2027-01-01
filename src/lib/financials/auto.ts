// The app's side of the automatic refresh (the work itself is ./refresh.ts): a page view that finds
// the published figures older than the latest NSE trading day (past 18:30 IST) schedules one chunk
// with after(), so the response is never held up; the cron (src/app/api/financials/refresh, every
// 10 minutes from 18:30 IST and hourly after) carries the run on days nobody visits. Only one chunk
// runs at a time across every instance (the run's lease), and when a chunk publishes the run the
// financials cache is revalidated so the site moves to the new date in one step.
//
// The other cron routes load the company table too, but run inside withoutVisitRefresh(): a chunk
// queued with after() at the end of a long cron call would be cut off by the function's time limit,
// and its lease would hold up the visit-triggered chunks until it lapsed.
//
// Off unless enabled: on by default only in Vercel production (VERCEL_ENV), off everywhere else
// (staging, PR previews, local dev, tests, scripts). Production and staging share one database, so a
// preview running an unreviewed parser must never publish figures the live site then shows.
// FINANCIALS_AUTO_REFRESH=1 turns it on, =0 off, wherever it runs. Imported only by server code
// (./load.ts and the route); it uses next/server and next/cache, so the scripts can't load it.
import { AsyncLocalStorage } from "node:async_hooks";
import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { runChunk, type ChunkResult } from "./refresh";
import { isRefreshDue } from "./trading-day";

/** The data-cache tag of the company table (./load.ts). */
export const FINANCIALS_TAG = "financials";
/** The basket ideas' cache tag (baskets/ideas-data.ts IDEAS_TAG), written out to keep that module out of this one. */
const IDEAS_TAG = "basket-ideas";

// A chunk after a page view: about this long fetching companies, then it saves and stops.
const VISIT_BUDGET_MS = 40_000;
// One attempt per instance at most this often (most find another chunk holding the lease, cheaply).
const ATTEMPT_EVERY_MS = 60_000;
const AFTER_ERROR_WAIT_MS = 10 * 60_000;

export function autoRefreshEnabled(): boolean {
  const v = process.env.FINANCIALS_AUTO_REFRESH;
  if (v === "1") return true;
  if (v === "0") return false;
  return process.env.VERCEL_ENV === "production";
}

let nextAttemptAt = 0;
let running = false;

// Set for the length of a cron route's work (withoutVisitRefresh): no chunk is queued from inside it.
const noVisitRefresh = new AsyncLocalStorage<true>();

/**
 * Runs `work` (a cron route's handler) with the visit trigger off: every ensureFinancials() inside it,
 * however deep (the baskets, the landing figures, the brief), loads the table without queuing a chunk.
 */
export function withoutVisitRefresh<T>(work: () => Promise<T>): Promise<T> {
  return noVisitRefresh.run(true, work);
}

/**
 * Called on every ensureFinancials() with the date the installed table is published at. Cheap and
 * synchronous; never throws (outside a request, e.g. generateStaticParams or the build, it does
 * nothing; inside withoutVisitRefresh it does nothing either).
 */
export function maybeScheduleRefresh(published: Date | null): void {
  try {
    if (!autoRefreshEnabled() || process.env.NEXT_PHASE === "phase-production-build" || noVisitRefresh.getStore()) return;
    const now = Date.now();
    if (running || now < nextAttemptAt || !isRefreshDue(published, new Date(now))) return;
    nextAttemptAt = now + ATTEMPT_EVERY_MS;
    after(async () => {
      running = true;
      try {
        await runFinancialsChunk(VISIT_BUDGET_MS);
      } catch (e) {
        nextAttemptAt = Date.now() + AFTER_ERROR_WAIT_MS;
        console.error("financials refresh: chunk failed", e);
      } finally {
        running = false;
      }
    });
  } catch {
    // after() outside a request scope: skip; the next page view or the cron will try.
  }
}

/** One chunk of the due refresh (the visit trigger and the cron route). */
export function runFinancialsChunk(budgetMs: number): Promise<ChunkResult> {
  return runChunk(prisma, {
    budgetMs,
    onPublished: () => {
      try {
        // Expire now (not stale-while-revalidate): the next request reads the newly published table.
        revalidateTag(FINANCIALS_TAG, { expire: 0 });
        // The rule-based baskets rank on these figures: their lists are marked stale too, served
        // as they are while the new ones build (stale-while-revalidate), so no visitor waits.
        revalidateTag(IDEAS_TAG, "max");
      } catch (e) {
        // From inside a prerender Next refuses; the data check (src/lib/data-check.ts) expires it instead.
        console.warn("financials refresh: published, the data check will refresh the cache within 15 minutes", String(e).slice(0, 120));
      }
    },
  });
}
