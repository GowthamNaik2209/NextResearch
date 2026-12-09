// The one query for the company table, so the app (./load.ts), the scripts and the tests read it
// the same way: every tracked company with its FY22-FY26 revenue/profit and ONE KpiSnapshot - its
// latest dated on or before the published date (./trading-day.ts publishedCutoff), so a refresh run
// that is still writing (./refresh.ts) never shows: every company switches together when it publishes.
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { readPriceFigures } from "@/lib/prices/figures-read";
import { withPriceFigures } from "./price-overlay";
import type { SupplierFinancials } from "@/lib/sector-content";
import { FISCAL_YEARS, rowToFinancials, type CompanyFinRow } from "./rows";
import { readInsurerRows, readLenderFigures } from "./blocks";
import { companyKind } from "./kinds";
import { publishedCutoff } from "./trading-day";
import { withTrend } from "./trend";
import { niftyFallbackDays, withNifty } from "./key-ratios";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";

let warnedNoRunsTable = false;

/** The newest snapshot date the app may show (null: no runs recorded, show each company's latest). */
export async function readPublishedCutoff(prisma: PrismaClient): Promise<Date | null> {
  try {
    const published = await prisma.financialsRun.findFirst({ where: { status: "PUBLISHED" }, orderBy: { snapshotDate: "desc" }, select: { snapshotDate: true } });
    if (published) return published.snapshotDate;
    const earliest = await prisma.financialsRun.findFirst({ orderBy: { snapshotDate: "asc" }, select: { snapshotDate: true } });
    return publishedCutoff(null, earliest?.snapshotDate ?? null);
  } catch (e) {
    // The FinancialsRun table not created yet (code deployed before its migration): no runs, as before.
    if ((e as { code?: string }).code !== "P2021") throw e;
    if (!warnedNoRunsTable) console.warn("company table: no FinancialsRun table yet (migration 20261023120000 not applied) - showing each company's latest snapshot");
    warnedNoRunsTable = true;
    return null;
  }
}

// The KpiSnapshot columns the table reads, named: a whole row would also ask for columns a database
// that is behind the schema does not have yet (the lender figures before migration 20261118120000).
const KPI_COLUMNS = {
  companyId: true, asOf: true, price: true, marketCap: true, pe: true, bookValue: true, divYield: true, roce: true, roe: true,
  faceValue: true, low52w: true, high52w: true, cagr1y: true, cagr3y: true, cagr5y: true,
} as const;
/** One company's snapshot as the table reads it (numbers as Prisma Decimals, or as numeric text from latestBefore). */
export type TableKpi = CompanyFinRow["kpis"][number] & { companyId: string };

/**
 * The tracked companies' snapshots dated exactly `cutoff`. A refresh run writes every company on its
 * snapshot date, so this one read (on the KpiSnapshot(asOf) index) finds nearly all of them, however
 * many days of snapshots the table holds.
 */
export async function kpisOn(prisma: PrismaClient, cutoff: Date | null): Promise<Map<string, TableKpi>> {
  if (!cutoff) return new Map();
  const kpis = await prisma.kpiSnapshot.findMany({ where: { asOf: cutoff, company: { tracked: true } }, select: KPI_COLUMNS });
  return new Map(kpis.map((k) => [k.companyId, k]));
}

// timestamp(3) columns hold UTC wall times (Prisma writes them so): compared and read back as UTC text.
const utcText = (d: Date) => d.toISOString().replace("T", " ").replace("Z", "");

type LatestRow = { companyId: string; later: boolean; asOf: string | null } & Omit<Record<keyof typeof KPI_COLUMNS, string | null>, "companyId" | "asOf">;

/**
 * For companies with no snapshot dated `cutoff` (a company the latest run missed, or every company
 * when there is no cutoff): each one's latest snapshot on or before it, one index seek per company
 * on KpiSnapshot(companyId, asOf), all in one query. `later`: companies with no snapshot that early
 * but some newer one (an IPO a run is adding), held back until that run publishes; an EXISTS stops
 * at the first row instead of counting them all.
 */
export async function latestBefore(prisma: PrismaClient, ids: string[], cutoff: Date | null): Promise<{ kpis: Map<string, TableKpi>; later: Set<string> }> {
  const kpis = new Map<string, TableKpi>();
  const later = new Set<string>();
  if (!ids.length) return { kpis, later };
  const upTo = cutoff ? Prisma.sql`AND k."asOf" <= ${utcText(cutoff)}::timestamp` : Prisma.empty;
  const rows = await prisma.$queryRaw<LatestRow[]>`
    SELECT c.id AS "companyId",
      l."asOf" IS NULL AND EXISTS (SELECT 1 FROM "KpiSnapshot" e WHERE e."companyId" = c.id) AS later,
      l."asOf", l.price, l."marketCap", l.pe, l."bookValue", l."divYield", l.roce, l.roe, l."faceValue",
      l."low52w", l."high52w", l."cagr1y", l."cagr3y", l."cagr5y"
    FROM unnest(${ids}::text[]) AS c(id)
    LEFT JOIN LATERAL (
      SELECT to_char(k."asOf", 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "asOf",
        k.price::text AS price, k."marketCap", k.pe::text AS pe, k."bookValue"::text AS "bookValue", k."divYield"::text AS "divYield",
        k.roce::text AS roce, k.roe::text AS roe, k."faceValue"::text AS "faceValue", k."low52w"::text AS "low52w",
        k."high52w"::text AS "high52w", k."cagr1y"::text AS "cagr1y", k."cagr3y"::text AS "cagr3y", k."cagr5y"::text AS "cagr5y"
      FROM "KpiSnapshot" k
      WHERE k."companyId" = c.id ${upTo}
      ORDER BY k."asOf" DESC
      LIMIT 1
    ) l ON true`;
  for (const { later: isLater, asOf, ...r } of rows) {
    if (asOf) kpis.set(r.companyId, { ...r, asOf: new Date(asOf) });
    else if (isLater) later.add(r.companyId);
  }
  return { kpis, later };
}

export async function readCompanyTableAt(prisma: PrismaClient, cutoff: Date | null): Promise<Record<string, SupplierFinancials>> {
  const [rows, onCutoff] = await Promise.all([
    prisma.company.findMany({
      where: { tracked: true },
      orderBy: { ticker: "asc" },
      select: {
        id: true,
        ticker: true,
        screenerSlug: true,
        externalId: true,
        financialsNote: true,
        screenOut: true,
        financials: { where: { year: { in: [...FISCAL_YEARS] } }, select: { year: true, revenueCr: true, netProfitCr: true } },
      },
    }),
    kpisOn(prisma, cutoff),
  ]);
  // Each company's latest snapshot on or before the cutoff: the cutoff's own, else looked up for just the rest.
  const rest = await latestBefore(prisma, rows.filter((r) => !onCutoff.has(r.id)).map((r) => r.id), cutoff);
  const kpis = new Map([...onCutoff, ...rest.kpis]);
  // The lender and insurer blocks (./blocks.ts): read on their own, so a database without their
  // columns or table yet still gives the rest of the table.
  const ofKind = (kind: "lender" | "insurer") => rows.filter((r) => companyKind(r.ticker) === kind);
  const [lenders, insurers] = await Promise.all([
    readLenderFigures(prisma, ofKind("lender").flatMap((r) => {
      const k = kpis.get(r.id);
      return k ? [{ companyId: r.id, asOf: k.asOf }] : [];
    })),
    readInsurerRows(prisma, ofKind("insurer").map((r) => r.id)),
  ]);
  // Each company's Trend percentile is ranked over this same table, so it moves with the published date.
  const table = withTrend(Object.fromEntries(
    rows.flatMap(({ id, ...r }) => {
      const k = kpis.get(id);
      // Held to a published date, a company whose first snapshot is newer (an IPO a run is adding)
      // joins the table when that run publishes, with everyone else.
      if (!k && rest.later.has(id)) return [];
      return [[r.ticker, rowToFinancials({ ...r, kpis: k ? [k] : [] }, { lender: lenders.get(id), insurer: insurers.get(id) })]];
    }),
  ));
  // The Nifty 50's 1Y return to each company's snapshot day (nearly all share one), for "1Y vs Nifty".
  const asOfDay = new Map(rows.flatMap((r) => {
    const k = kpis.get(r.id);
    return k && table[r.ticker] ? [[r.ticker, k.asOf.toISOString().slice(0, 10)] as const] : [];
  }));
  const nifty = await niftyCloses(prisma, [...asOfDay.values()]);
  // A snapshot taken before today's index close is stored runs both 1Y returns to the last stored
  // close: the stocks' closes for that day and a year before, read for just those companies.
  const fallback = niftyFallbackDays(nifty, asOfDay.values());
  const stocks = fallback.size ? await stockCloses(prisma, [...asOfDay].filter(([, d]) => fallback.has(d)).map(([t]) => t), [...new Set(fallback.values())]) : new Map();
  return withNifty(table, asOfDay, nifty, stocks);
}

/** The stored Nifty 50 closes from a year (and a week) before the earliest day to the latest; none when the store can't say. */
async function niftyCloses(prisma: PrismaClient, days: string[]): Promise<{ t: string; c: number }[]> {
  if (!days.length) return [];
  const sorted = [...days].sort();
  const from = new Date(Date.parse(sorted[0]) - 372 * 86_400_000);
  try {
    const bars = await prisma.priceBar.findMany({
      where: { key: BENCHMARKS.nifty50.symbol, day: { gte: from, lte: new Date(`${sorted[sorted.length - 1]}T00:00:00Z`) } },
      orderBy: { day: "asc" },
      select: { day: true, close: true },
    });
    return bars.map((b) => ({ t: b.day.toISOString().slice(0, 10), c: b.close }));
  } catch (e) {
    // One optional tile: a failed read (the store's tables not created yet, a pooler timeout) leaves
    // it blank and never fails the whole table.
    if ((e as { code?: string }).code !== "P2021") console.warn("company table: Nifty closes not read", e);
    return [];
  }
}

/**
 * Stored closes for `tickers` in the week up to each `end` day and the fortnight up to the same date
 * a year before: all withNifty() needs, without reading a year of bars per company.
 */
async function stockCloses(prisma: PrismaClient, tickers: string[], ends: string[]): Promise<Map<string, { t: string; c: number }[]>> {
  const out = new Map<string, { t: string; c: number }[]>();
  if (!tickers.length || !ends.length) return out;
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
  const windows = ends.flatMap((e) => {
    const yearAgo = `${Number(e.slice(0, 4)) - 1}${e.slice(4)}`;
    // The week up to `e` (a stock's last stored close may be a day or two older) and the fortnight up to a year before.
    return [{ day: { gte: new Date(Date.parse(e) - 7 * 86_400_000), lte: day(e) } }, { day: { gte: new Date(Date.parse(yearAgo) - 14 * 86_400_000), lte: day(yearAgo) } }];
  });
  try {
    const bars = await prisma.priceBar.findMany({ where: { key: { in: tickers }, OR: windows }, orderBy: { day: "asc" }, select: { key: true, day: true, close: true } });
    for (const b of bars) {
      const list = out.get(b.key) ?? [];
      list.push({ t: b.day.toISOString().slice(0, 10), c: b.close });
      out.set(b.key, list);
    }
  } catch (e) {
    // One optional tile, as for the Nifty's closes: a failed read leaves it with its reason.
    if ((e as { code?: string }).code !== "P2021") console.warn("company table: stock closes not read", e);
  }
  return out;
}

/** The table as the site shows it, with the published date it is held to. */
// Every price-based figure on it (returns, 52-week range, trend, 1Y vs Nifty) from the price store's
// figures to one day (./price-overlay.ts); Screener's fundamentals and valuation as stored.
export async function readPublishedTable(prisma: PrismaClient): Promise<{ byTicker: Record<string, SupplierFinancials>; published: Date | null }> {
  const published = await readPublishedCutoff(prisma);
  const [table, figures] = await Promise.all([readCompanyTableAt(prisma, published), readPriceFigures(prisma)]);
  return { byTicker: withPriceFigures(table, figures), published };
}

/**
 * The published table with Screener's own figures, not the price store's: what the company refresh
 * reads to write a company's next snapshot from its last one, so only Screener's figures go back in.
 */
export async function readCompanyTable(prisma: PrismaClient): Promise<Record<string, SupplierFinancials>> {
  return readCompanyTableAt(prisma, await readPublishedCutoff(prisma));
}
