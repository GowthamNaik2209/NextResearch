// A short text that changes when anything the company table shows changes (./query.ts reads the same
// rows). The site keeps the marker of the figures it is showing (./load.ts); the data check
// (src/lib/data-check.ts) compares it with the database's.
import type { PrismaClient } from "@/generated/prisma/client";
import { Prisma } from "@/generated/prisma/client";
import { readPublishedCutoff } from "./query";
import { FISCAL_YEARS } from "./rows";

const utcText = (d: Date) => d.toISOString().replace("T", " ").replace("Z", "");

/** The marker of the stored figures. Read-only, one statement after the published date's. */
export async function readTableMarker(prisma: PrismaClient): Promise<string> {
  const cutoff = await readPublishedCutoff(prisma);
  // Each company's own latest snapshot, as the table shows it. One after the published date belongs to
  // a run still writing, which shows nowhere until it publishes.
  const upTo = cutoff ? Prisma.sql`AND s."asOf" <= ${utcText(cutoff)}::timestamp` : Prisma.empty;
  const [row] = await prisma.$queryRaw<{ marker: string }[]>`
    SELECT md5(concat_ws('/',
      ${cutoff ? utcText(cutoff) : "none"}::text,
      (SELECT md5(string_agg(concat_ws('|', c.id, c.ticker, c."screenerSlug", c."externalId", c."financialsNote", c."screenOut"), ';' ORDER BY c.id)) FROM "Company" c WHERE c.tracked),
      (SELECT md5(string_agg(f::text, ';' ORDER BY f.id)) FROM "FinancialSnapshot" f WHERE f.year = ANY(${[...FISCAL_YEARS]}::int[])),
      (SELECT md5(string_agg(k::text, ';' ORDER BY k.id)) FROM "Company" c
        CROSS JOIN LATERAL (SELECT * FROM "KpiSnapshot" s WHERE s."companyId" = c.id ${upTo} ORDER BY s."asOf" DESC LIMIT 1) k WHERE c.tracked),
      (SELECT md5(string_agg(i::text, ';' ORDER BY i.id)) FROM "InsurerMetric" i),
      (SELECT concat_ws('|', p.day, p."finishedAt") FROM "PriceFigureRun" p WHERE p."finishedAt" IS NOT NULL ORDER BY p.day DESC LIMIT 1)
    )) AS marker`;
  return row.marker;
}

/**
 * The marker of what the site is showing, for the data check: the figures' own (`table`, kept with
 * them) when it is the one the pages read (`marker`). Kept moments apart while the data was changing
 * they can differ: that matches nothing stored, so the check expires both and they are read again.
 */
export const shownMark = (table: string, marker: string): string => (table === marker ? marker : `mixed ${table} ${marker}`);

/**
 * Whether a server asks for the company table again: it has none, the site's figures have moved on
 * from the ones it holds, or `recheckMs` has passed. `marker` null: it couldn't be read.
 */
export function loadDue(s: { installed: boolean; marker: string | null; installedMarker: string | null; checkedAt: number; now: number; recheckMs: number }): boolean {
  return !s.installed || (s.marker !== null && s.marker !== s.installedMarker) || s.now - s.checkedAt >= s.recheckMs;
}
