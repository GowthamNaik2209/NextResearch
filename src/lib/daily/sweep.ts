// The evening news sweep: headlines for every covered company, stored once each (by URL), so the 11:15 pm
// build reads them instead of fetching. Four runs a night, each working leased chunks (as PriceRun does)
// so no single function outruns its time limit. Headlines and filings are kept 14 days.
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { CORE_CENTRALITY, listCompanyMetrics, type CompanyMetrics, type NewsItem } from "@/lib/sector-content/insights";
import { liveForCompany, mapPool } from "@/lib/live/news";
import { ensureFinancials } from "@/lib/financials/load";
import { KEEP_DAYS, istDay } from "./dates";

const CHUNK = 60;
/** Headlines written per statement. */
const STORE_BATCH = 200;
const POOL = 6;
const LEASE_MS = 4 * 60_000;
const DAY_MS = 86_400_000;
const IST_HOUR_MS = 3_600_000;
const PRUNE_HOUR_IST = 18;

/** Every covered company once, under its home industry (the one where its centrality is highest). */
export function sweepCompanies(): CompanyMetrics[] {
  const best = new Map<string, CompanyMetrics>();
  for (const c of listCompanyMetrics()) {
    if (c.centrality < CORE_CENTRALITY) continue;
    const cur = best.get(c.ticker);
    if (!cur || c.centrality > cur.centrality) best.set(c.ticker, c);
  }
  return [...best.values()];
}

/** The next [start, end) slice from `cursor`, or null when the cursor has reached the end. */
export function nextChunk(cursor: number, total: number, size: number): [number, number] | null {
  if (cursor >= total) return null;
  return [cursor, Math.min(cursor + size, total)];
}

/** True when `ts` falls in IST hour 18 (the 6 pm run, cron 30 12 UTC), the run that prunes old rows. */
export function isPruneRun(ts: number): boolean {
  return new Date(ts + 5.5 * IST_HOUR_MS).getUTCHours() === PRUNE_HOUR_IST;
}

/** The StoredHeadline columns for one headline (editionCovers is left alone: only a build sets it). */
export function toHeadlineRow(n: NewsItem) {
  return {
    url: n.url,
    ticker: n.ticker,
    sectorSlug: n.sectorSlug,
    headline: n.headline,
    source: n.source,
    publishedAt: new Date(n.ts),
  };
}

async function storeHeadlines(items: NewsItem[]): Promise<number> {
  const rows = [...new Map(items.map((n) => [n.url, toHeadlineRow(n)])).values()];
  // One statement per batch, not one per headline: a new URL is added, a known one refreshed
  // (editionCovers is not named, so it stays as a build left it).
  // Times go as UTC text cast to the column's type, so the stored value never depends on the machine's time zone.
  const now = new Date().toISOString();
  for (let i = 0; i < rows.length; i += STORE_BATCH) {
    const values = rows.slice(i, i + STORE_BATCH).map((r) => Prisma.sql`(${r.url}, ${r.ticker}, ${r.sectorSlug}, ${r.headline}, ${r.source}, ${r.publishedAt.toISOString()}::timestamp, ${now}::timestamp)`);
    await prisma.$executeRaw`
      INSERT INTO "StoredHeadline" ("url", "ticker", "sectorSlug", "headline", "source", "publishedAt", "fetchedAt")
      VALUES ${Prisma.join(values)}
      ON CONFLICT ("url") DO UPDATE SET
        "ticker" = EXCLUDED."ticker", "sectorSlug" = EXCLUDED."sectorSlug", "headline" = EXCLUDED."headline",
        "source" = EXCLUDED."source", "publishedAt" = EXCLUDED."publishedAt", "fetchedAt" = EXCLUDED."fetchedAt"`;
  }
  return rows.length;
}

/** Claims the day's sweep lease atomically; returns the row, or null when another run holds it. */
async function claimLease(day: string, total: number, now: Date) {
  const dayDate = new Date(`${day}T00:00:00Z`);
  try {
    await prisma.dailyRun.create({ data: { day: dayDate, kind: "sweep", total } });
  } catch (e) {
    if ((e as { code?: string }).code !== "P2002") throw e; // already created today (or by a racing run)
  }
  const claimed = await prisma.dailyRun.updateMany({
    where: { day: dayDate, kind: "sweep", OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }] },
    data: { leaseUntil: new Date(now.getTime() + LEASE_MS), total },
  });
  if (claimed.count === 0) return null;
  return prisma.dailyRun.findUniqueOrThrow({ where: { day_kind: { day: dayDate, kind: "sweep" } } });
}

async function prune(now: Date) {
  const cutoff = new Date(now.getTime() - KEEP_DAYS * DAY_MS);
  await prisma.storedHeadline.deleteMany({ where: { publishedAt: { lt: cutoff } } });
  await prisma.storedFiling.deleteMany({ where: { filedAt: { lt: cutoff } } });
}

export async function runSweep(deadlineMs: number): Promise<{ day: string; done: number; total: number; stored: number }> {
  const started = Date.now();
  const now = new Date(started);
  const day = istDay(started);
  // The company list reads the company table; on a cold server nothing else has loaded it yet
  // (a quiet weekend evening), and without this the run fails before it stores a headline.
  await ensureFinancials({ scheduleRefresh: false });
  const companies = sweepCompanies();
  const total = companies.length;
  const run = await claimLease(day, total, now);
  if (!run) return { day, done: 0, total, stored: 0 }; // another run holds the lease

  let cursor = run.cursor >= total ? 0 : run.cursor; // a finished pass starts again: later sweeps refresh
  let stored = 0;
  let done = 0;
  try {
    for (;;) {
      const left = deadlineMs - (Date.now() - started);
      const chunk = nextChunk(cursor, total, CHUNK);
      if (left <= 0 || !chunk) break;
      const slice = companies.slice(chunk[0], chunk[1]);
      const results = await mapPool(slice, POOL, liveForCompany, left);
      stored += await storeHeadlines(results.flat());
      if (results.length < slice.length) break; // out of time mid-chunk: redo it next run (upserts are idempotent)
      cursor = chunk[1];
      done += slice.length;
      await prisma.dailyRun.update({ where: { id: run.id }, data: { cursor, leaseUntil: new Date(Date.now() + LEASE_MS) } });
    }
    if (isPruneRun(started)) await prune(now);
  } finally {
    await prisma.dailyRun.update({
      where: { id: run.id },
      data: { cursor, leaseUntil: null, finishedAt: cursor >= total ? new Date() : null },
    });
  }
  return { day, done, total, stored };
}
