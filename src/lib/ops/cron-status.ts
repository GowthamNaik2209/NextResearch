// Which cron outcomes count as failures. Vercel's cron log marks a run failed only by its HTTP status,
// so every cron route answers 503 (with its usual JSON body) when the job ran but did not get its work
// done: a refresh blocked or failed, a send that left people out, a job run on an unfinished price
// store. Cheap outcomes (nothing to do, already done, another run busy, switched off) stay 200, and a
// thrown error stays 500. Pure, so the mapping is tested on its own (cron-status.test.ts).
import type { ChunkResult } from "@/lib/financials/refresh";
import type { FlowsSummary } from "@/lib/flows/refresh";
import type { BuildResult, SendResult } from "@/lib/brief/run";
import type { CheckReport, SendReport } from "@/lib/signals/alerts";
import type { BasketReturnsResult } from "@/lib/baskets/basket-returns";
import { LAST_INDEX_SLOT_IST_MIN, pastLastSlot, pricesOk, type PricesReady } from "@/lib/prices/run-status";
import type { PriceChunkResult } from "@/lib/prices/refresh";

export const DEGRADED_STATUS = 503;

/** The route's JSON body, 503 when the outcome is degraded. */
export const cronJson = (body: unknown, degraded: boolean): Response => Response.json(body, { status: degraded ? DEGRADED_STATUS : 200 });

/**
 * Screener refused us or is down (blocked), the run missed too many companies (failed), or its
 * figures failed the pre-publish check (held). The last two need a manual run and stay degraded on
 * every later call that day.
 */
export const financialsDegraded = (r: Pick<ChunkResult, "status">) => r.status === "blocked" || r.status === "failed" || r.status === "held";

/** A source that could not be read at all. Partial reads and NSE not having published yet are normal. */
export const flowsDegraded = (s: FlowsSummary) => [s.cash, s.oi, s.deals, s.sectors, s.official].some((x) => x.status === "failed");

/**
 * The price top-up call: Yahoo refused us, or from the evening's last slot on the day is still not
 * done or has no Nifty 50 bar (earlier slots leave that to the next one). Another call holding the
 * run (busy) or nothing left to do is fine; the health check catches a run that never finishes.
 */
export function priceTopUpDegraded(r: Pick<PriceChunkResult, "status">, ready: PricesReady, now: number): boolean {
  if (r.status === "stopped") return true;
  if (r.status === "busy" || r.status === "up-to-date") return false;
  return pastLastSlot(ready.day, now) && !pricesOk(ready);
}

/**
 * The index job (/api/prices/indices): Yahoo refused us, or from its last slot on the Nifty 50 still
 * lacks the day's bar. The day's run stays unfinished until the stocks' top-up, so only the index counts.
 */
export function indexTopUpDegraded(r: Pick<PriceChunkResult, "status">, ready: Pick<PricesReady, "day" | "state" | "indexCurrent">, now: number): boolean {
  if (r.status === "stopped") return true;
  if (r.status === "busy" || ready.state === "disabled") return false;
  return pastLastSlot(ready.day, now, LAST_INDEX_SLOT_IST_MIN) && !ready.indexCurrent;
}

/** The basket figures: run on unfinished prices, a basket left out, or the rule-based lists' warm-up failing. */
export const basketsDegraded = (prices: PricesReady, returns: Pick<BasketReturnsResult, "skipped">, ideas: unknown) =>
  !pricesOk(prices) || returns.skipped.length > 0 || ideas === null;

/** The landing figures: run on unfinished prices, or not built within the call. */
export const landingDegraded = (prices: PricesReady, warm: { done: boolean }) => !pricesOk(prices) || !warm.done;

/**
 * Signal alerts: run on unfinished prices, emails with no clear answer from Resend, or more than a
 * tenth of the signals failing to load (one user's broken signal alone isn't an outage).
 */
export function signalsDegraded(prices: PricesReady, check: CheckReport, send: SendReport): boolean {
  if (!pricesOk(prices) || (send.unconfirmed ?? 0) > 0) return true;
  return check.failed > Math.max(2, 0.1 * (check.checked + check.failed));
}

/**
 * The brief's build: no close to go by, or a close older than the latest due trading day (the
 * Nifty 50 missed the day's bar, so the brief finds the older close already sent and nobody gets one).
 * "already sent" for the latest due day is the normal morning after a holiday.
 */
export function briefBuildDegraded(r: BuildResult, latestDue: string, prices: PricesReady): boolean {
  if (r.status === "no close" || !r.day) return true;
  return r.day < latestDue || !pricesOk(prices);
}

/** The brief's send: someone left out (the 8:15 run retries them; a "dry run" is the mailer switched off). */
export const briefSendDegraded = (r: Pick<SendResult, "status">) => r.status === "partly sent";
