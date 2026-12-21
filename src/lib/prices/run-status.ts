// How far the day's price top-up has got (./refresh.ts, one PriceRun row per trading day), for the
// cron jobs that read the store after it: the basket figures (17:00 IST, again at 20:00), the landing
// page's figures (17:15), the signal alerts (17:30) and the next morning's brief (07:30). Each waits a little while a
// top-up chunk still holds the day's lease, then goes ahead either way and says in its reply whether
// the prices were ready, so a job run on a half-finished store shows up as degraded in the cron log
// instead of quietly mixing yesterday's bars with today's.
//
// Ready means the run is marked finished and the Nifty 50 has the day's bar: the "latest close"
// everywhere is dated by that series (lastTradingDay in src/lib/baskets/ideas-data.ts).
import type { PrismaClient } from "@/generated/prisma/client";
import { latestClosedTradingDay } from "@/lib/financials/trading-day";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { IST_OFFSET_MS } from "@/lib/ist";

const INDEX_KEY = BENCHMARKS.nifty50.symbol;

/**
 * finished: the day's run is marked done. running: a chunk holds its lease now. unfinished: started
 * but no chunk is running. missing: no run for the day at all. disabled: PRICES_AUTO_REFRESH=0.
 */
export type PriceRunState = "finished" | "running" | "unfinished" | "missing" | "disabled";

export type PricesReady = {
  day: string;
  state: PriceRunState;
  /** The Nifty 50's last stored bar is the day's. */
  indexCurrent: boolean;
  done: number | null;
  total: number | null;
  failed: number | null;
  waitedMs: number;
};

/**
 * The vercel.json top-up slots fetch at 16:15, 16:25 and 16:35 IST (16:41 writes the figures; 19:30 to
 * 19:56 are the backups): past 16:35, an unfinished run is late.
 */
export const LAST_TOP_UP_SLOT_IST_MIN = 16 * 60 + 35;
/** The index job's slots (/api/prices/indices) run at 15:45, 15:55 and 16:05 IST: past the last, an index without the day's close is late. */
export const LAST_INDEX_SLOT_IST_MIN = 16 * 60 + 5;

export function runState(run: { finishedAt: Date | null; leaseUntil: Date | null } | null, now: number): PriceRunState {
  if (!run) return "missing";
  if (run.finishedAt) return "finished";
  return run.leaseUntil && run.leaseUntil.getTime() > now ? "running" : "unfinished";
}

/** Prices the jobs after the top-up can trust (a switched-off top-up is nobody's failure). */
export const pricesOk = (r: Pick<PricesReady, "state" | "indexCurrent">) => r.state === "disabled" || (r.state === "finished" && r.indexCurrent);

/** True once the last top-up slot (or `slotMinutes` IST, another job's last slot) of `day` (an ISO trading day) has run. */
export function pastLastSlot(day: string, now: number, slotMinutes = LAST_TOP_UP_SLOT_IST_MIN): boolean {
  return now >= Date.parse(`${day}T00:00:00Z`) - IST_OFFSET_MS + slotMinutes * 60_000;
}

/** The latest due trading day's top-up as it stands now. */
export async function pricesReady(prisma: PrismaClient, now = new Date(), waitedMs = 0): Promise<PricesReady> {
  const target = latestClosedTradingDay(now);
  const day = target.toISOString().slice(0, 10);
  if (process.env.PRICES_AUTO_REFRESH === "0") return { day, state: "disabled", indexCurrent: true, done: null, total: null, failed: null, waitedMs };
  const [run, index] = await Promise.all([
    prisma.priceRun.findUnique({ where: { day: target }, select: { finishedAt: true, leaseUntil: true, done: true, total: true, failed: true } }),
    prisma.priceSeries.findUnique({ where: { key: INDEX_KEY }, select: { lastDay: true } }),
  ]);
  return {
    day,
    state: runState(run, now.getTime()),
    indexCurrent: !!index?.lastDay && index.lastDay.getTime() >= target.getTime(),
    done: run?.done ?? null,
    total: run?.total ?? null,
    failed: run?.failed.length ?? null,
    waitedMs,
  };
}

/**
 * The day's top-up, waiting (until `deadline`, a Date.now() value) while a chunk is still running.
 * Never throws for a slow top-up: the caller goes ahead and reports `pricesOk(...)` false.
 */
export async function waitForPrices(prisma: PrismaClient, deadline: number, pollMs = 10_000): Promise<PricesReady> {
  const start = Date.now();
  let got = await pricesReady(prisma, new Date(), 0);
  while (got.state === "running" && Date.now() + pollMs < deadline) {
    await new Promise((r) => setTimeout(r, pollMs));
    got = await pricesReady(prisma, new Date(), Date.now() - start);
  }
  return got;
}
