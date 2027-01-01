// A short text that changes when anything the company table shows changes (./query.ts reads the same
// rows). The site keeps the marker of the figures it is showing (./load.ts); the data check
// (src/lib/data-check.ts) compares it with the database's.
import type { PrismaClient } from "@/generated/prisma/client";
import { Prisma } from "@/generated/prisma/client";
import { readPublishedCutoff } from "./query";
import { FISCAL_YEARS } from "./rows";

// Snapshots this long before the published date are looked at: a company the last run missed shows an
// older one. Later ones belong to a run still writing, which shows nowhere until it publishes.
const SNAPSHOT_DAYS = 14;
const utcText = (d: Date) => d.toISOString().replace("T", " ").replace("Z", "");

/** The marker of the stored figures. Read-only, one statement after the published date's. */
export async function readTableMarker(prisma: PrismaClient): Promise<string> {
  const cutoff = await readPublishedCutoff(prisma);
  const snapshots = cutoff
    ? Prisma.sql`WHERE k."asOf" <= ${utcText(cutoff)}::timestamp AND k."asOf" > ${utcText(new Date(cutoff.getTime() - SNAPSHOT_DAYS * 86_400_000))}::timestamp`
    : Prisma.empty;
  const [row] = await prisma.$queryRaw<{ marker: string }[]>`
    SELECT md5(concat_ws('/',
      ${cutoff ? utcText(cutoff) : "none"}::text,
      (SELECT md5(string_agg(concat_ws('|', c.id, c.ticker, c."screenerSlug", c."externalId", c."financialsNote", c."screenOut"), ';' ORDER BY c.id)) FROM "Company" c WHERE c.tracked),
      (SELECT md5(string_agg(f::text, ';' ORDER BY f.id)) FROM "FinancialSnapshot" f WHERE f.year = ANY(${[...FISCAL_YEARS]}::int[])),
      (SELECT md5(string_agg(k::text, ';' ORDER BY k.id)) FROM "KpiSnapshot" k ${snapshots}),
      (SELECT md5(string_agg(i::text, ';' ORDER BY i.id)) FROM "InsurerMetric" i),
      (SELECT concat_ws('|', p.day, p."finishedAt") FROM "PriceFigureRun" p WHERE p."finishedAt" IS NOT NULL ORDER BY p.day DESC LIMIT 1)
    )) AS marker`;
  return row.marker;
}

/**
 * Whether a server asks for the company table again: it has none, the site's figures have moved on
 * from the ones it holds, or `recheckMs` has passed. `marker` null: it couldn't be read.
 */
export function loadDue(s: { installed: boolean; marker: string | null; installedMarker: string | null; checkedAt: number; now: number; recheckMs: number }): boolean {
  return !s.installed || (s.marker !== null && s.marker !== s.installedMarker) || s.now - s.checkedAt >= s.recheckMs;
}
