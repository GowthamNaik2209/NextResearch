// The stored period figures (BasketReturn): each industry & policy basket's return, deepest fall
// and lead over the Nifty 50 for every period of the Baskets page's menu (periods.ts), so the
// heatmap and table switch periods at once instead of running a dozen backtests in the browser.
// Filled after the price store's daily top-up (src/app/api/prices/refresh, and by hand with
// scripts/refresh-basket-returns.ts) from the same backtests the API serves: four per basket (1M,
// 6M, 1Y, 3Y), the shorter periods cut from them. The landing page reads them through Next's shared
// cache (readBasketReturnsCached, expired by each rebuild). Server side only.
import { unstable_cache, revalidateTag } from "next/cache";
import type { PrismaClient } from "@/generated/prisma/client";
import { prisma as appPrisma } from "@/lib/prisma";
import { basketSymbolChart } from "@/lib/prices/store";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import type { ChartRange, PricePoint } from "@/lib/live/yahoo";
import { listIndustryBaskets } from "./industry";
import { PERIODS, PERIOD_SRC, isPeriod, periodFigures, type Period } from "./periods";
import { backtestBasket, pricesPending } from "./run";
import type { BasketFigures } from "./stats";
import { heldStrategy } from "./strategy";

const RANGES: ChartRange[] = [...new Set(PERIODS.map((p) => PERIOD_SRC[p].range))];
// Baskets backtested at once; each reads up to 8 price histories at a time.
const CONCURRENCY = 3;
// Rounds over the backtests a run skipped.
const PASSES = 3;
// Older than this and the stored figures are left out (the cron has stopped): the page falls back
// to backtesting in the browser rather than show last week's numbers as today's.
const STALE_MS = 4 * 86_400_000;

/** The shared-cache tag on the stored figures (readBasketReturnsCached): refreshBasketReturns expires it after writing. */
export const BASKET_RETURNS_TAG = "basket-returns";

export type BasketReturnsResult = { baskets: number; rows: number; skipped: string[] };

/** Works out every industry basket's figures for every period and writes them (upserts; baskets no longer listed are removed). */
export async function refreshBasketReturns(
  prisma: PrismaClient,
  opts: { deadline?: number; concurrency?: number; log?: (m: string) => void } = {},
): Promise<BasketReturnsResult> {
  const log = opts.log ?? (() => {});
  const baskets = listIndustryBaskets().filter((b) => b.stocks.length);
  // The Nifty 50's closes are every figure's lead (vs) and every backtest's calendar. Without them (no
  // series, or the store couldn't be read just now) nothing is written: the run fails and is tried
  // again, rather than storing a day of figures with no lead over the Nifty.
  const bench = new Map<ChartRange, PricePoint[]>();
  for (const r of RANGES) {
    const pts = (await basketSymbolChart(BENCHMARKS.nifty50.symbol, r))?.points;
    if (!pts || pts.length < 2) throw new Error(`basket returns: no Nifty 50 ${r} closes in the price store; nothing written`);
    bench.set(r, pts);
  }

  const rows: { slug: string; period: Period; ret: number; maxDd: number; vs: number | null; asOf: Date }[] = [];
  // One backtest per basket and range. A stock's prices still loading (a slow store read, or the
  // store unreadable just now) skips that backtest; skipped ones are tried again, with the prices fetched so far now cached.
  let todo = baskets.flatMap((b) => RANGES.map((range) => ({ b, range })));
  for (let pass = 0; pass < PASSES && todo.length; pass++) {
    const queue = [...todo];
    const again: typeof todo = [];
    await Promise.all(
      Array.from({ length: opts.concurrency ?? CONCURRENCY }, async () => {
        for (let job = queue.shift(); job; job = queue.shift()) {
          const { b, range } = job;
          if (opts.deadline && Date.now() > opts.deadline) {
            again.push(job);
            continue;
          }
          const bt = await backtestBasket(b.stocks.map((s) => s.ticker), range, heldStrategy()).catch(() => null);
          // Not kept with a stock's prices still loading: that would be a different basket's figure.
          if (!bt?.points.length || pricesPending(bt)) {
            again.push(job);
            continue;
          }
          const asOf = new Date(`${bt.points[bt.points.length - 1].t}T00:00:00Z`);
          for (const period of PERIODS.filter((p) => PERIOD_SRC[p].range === range)) {
            const f = periodFigures(bt.points, bench.get(range) ?? null, period);
            if (f && Number.isFinite(f.ret)) rows.push({ slug: b.slug, period, ret: f.ret, maxDd: f.maxDd, vs: f.vs, asOf });
          }
          log(`  ${b.slug} ${range}`);
        }
      }),
    );
    todo = again;
  }
  const skipped = todo.map(({ b, range }) => `${b.slug} ${range}`);

  await prisma.basketReturn.deleteMany({ where: { slug: { notIn: baskets.map((b) => b.slug) } } });
  await upsertBasketReturns(prisma, rows);
  // The landing page's cached copy (readBasketReturnsCached) reads the new figures on its next visit.
  // Outside a Next server (scripts/refresh-basket-returns.ts) there is no cache to expire: the copy
  // catches up within CACHED_SECONDS.
  try {
    revalidateTag(BASKET_RETURNS_TAG, { expire: 0 });
  } catch {
    // Not in a Next server.
  }
  return { baskets: baskets.length, rows: rows.length, skipped };
}

// timestamp(3) columns hold UTC wall times (Prisma writes @updatedAt so).
const utcText = (d: Date) => d.toISOString().replace("T", " ").replace("Z", "");

/**
 * Every row in one statement (INSERT ... ON CONFLICT over unnest'd arrays): one round trip and
 * milliseconds on the pooler for the ~300 rows, where an upsert per row took ~300. Rows a run
 * skipped keep their last figures; updatedAt is set as Prisma's @updatedAt would (the write's time, UTC).
 */
export async function upsertBasketReturns(
  prisma: PrismaClient,
  rows: { slug: string; period: string; ret: number; maxDd: number; vs: number | null; asOf: Date }[],
  now = new Date(),
): Promise<number> {
  if (!rows.length) return 0;
  return prisma.$executeRaw`
    INSERT INTO "BasketReturn" ("slug", "period", "ret", "maxDd", "vs", "asOf", "updatedAt")
    SELECT r.slug, r.period, r.ret, r."maxDd", r.vs, r."asOf", ${utcText(now)}::timestamp
    FROM unnest(
      ${rows.map((r) => r.slug)}::text[], ${rows.map((r) => r.period)}::text[], ${rows.map((r) => r.ret)}::float8[],
      ${rows.map((r) => r.maxDd)}::float8[], ${rows.map((r) => r.vs)}::float8[], ${rows.map((r) => r.asOf.toISOString().slice(0, 10))}::date[]
    ) AS r(slug, period, ret, "maxDd", vs, "asOf")
    ON CONFLICT ("slug", "period") DO UPDATE SET
      "ret" = EXCLUDED."ret", "maxDd" = EXCLUDED."maxDd", "vs" = EXCLUDED."vs", "asOf" = EXCLUDED."asOf", "updatedAt" = EXCLUDED."updatedAt"`;
}

type StoredRow = { slug: string; period: string; ret: number; maxDd: number; vs: number | null; updatedAt: Date };
// The columns the figures need, named (the row's asOf is the backtests' own business).
const ROW_COLUMNS = { slug: true, period: true, ret: true, maxDd: true, vs: true, updatedAt: true } as const;

/** Rows by period, then industry slug; rows older than STALE_MS (the cron has stopped) left out. */
export function figuresByPeriod(rows: StoredRow[], now = Date.now()): Partial<Record<Period, Record<string, BasketFigures>>> {
  const out: Partial<Record<Period, Record<string, BasketFigures>>> = {};
  for (const r of rows) {
    if (!isPeriod(r.period) || r.updatedAt.getTime() < now - STALE_MS) continue;
    (out[r.period] ??= {})[r.slug] = { ret: r.ret, maxDd: r.maxDd, vs: r.vs };
  }
  return out;
}

/** The stored figures by period, then industry slug. Empty when the table is missing, empty or stale. */
export async function readBasketReturns(prisma: PrismaClient): Promise<Partial<Record<Period, Record<string, BasketFigures>>>> {
  let rows: StoredRow[] = [];
  // Never takes the page down: without the table (not migrated yet) the browser backtests as before.
  try {
    rows = await prisma.basketReturn.findMany({ where: { updatedAt: { gte: new Date(Date.now() - STALE_MS) } }, select: ROW_COLUMNS });
  } catch (e) {
    console.error("[baskets] reading stored period figures failed", e);
  }
  return figuresByPeriod(rows);
}

// The shared cache's copy is a backstop for a rebuild that couldn't expire BASKET_RETURNS_TAG (a run by hand).
const CACHED_SECONDS = 60 * 60;
const cachedRows = unstable_cache(
  async () => (await appPrisma.basketReturn.findMany({ select: ROW_COLUMNS })).map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() })),
  ["basket-returns-rows-v1"],
  { revalidate: CACHED_SECONDS, tags: [BASKET_RETURNS_TAG] },
);

/**
 * readBasketReturns from Next's shared data cache (one read per rebuild across every server
 * instance, not one per visit): for pages every visitor loads (the landing page). The staleness cut
 * is made on each read, so a cached copy never outlives it.
 */
export async function readBasketReturnsCached(): Promise<Partial<Record<Period, Record<string, BasketFigures>>>> {
  try {
    return figuresByPeriod((await cachedRows()).map((r) => ({ ...r, updatedAt: new Date(r.updatedAt) })));
  } catch (e) {
    console.error("[baskets] reading stored period figures failed", e);
    return {};
  }
}
