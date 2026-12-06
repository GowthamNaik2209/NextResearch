// Pro tables, the ownership columns: each company's latest quarter-end shareholding and its change
// over the quarter before and over the same quarter a year before, read (never written) from the Shareholding table the daily company
// refresh fills (src/lib/flows/shareholding.ts). Kept 10 minutes per server instance. REITs and
// InvITs have no rows (they file unitholding), so they are simply absent from the map.
import { prisma } from "@/lib/prisma";
import { cached } from "@/lib/live/cache";

export type Holding = {
  /** The quarter end, YYYY-MM-DD. */
  quarter: string;
  promoters: number | null;
  fii: number | null;
  dii: number | null;
  public: number | null;
  shareholders: number | null;
  /** Percentage points over the quarter before; null with no quarter before or a side unreported. */
  dPromoters: number | null;
  dFii: number | null;
  dDii: number | null;
  /** Percentage points over the same quarter a year before; null with that quarter missing or a side unreported. */
  dPromoters1y: number | null;
  dFii1y: number | null;
  /** The number of shareholders over the same quarter a year before, % change. */
  dShareholders1y: number | null;
};

export type HoldingRow = {
  ticker: string;
  quarter: Date;
  promoters: number | null;
  fii: number | null;
  dii: number | null;
  public: number | null;
  shareholders: number | null;
};

const TTL_MS = 10 * 60_000;
// Two quarters are needed; two years back leaves room for a company that filed late.
const LOOKBACK_MS = 2 * 366 * 86_400_000;
// Screener's table sometimes adds a month-end column (after a listing or a share issue): only true
// quarter ends are compared, so a change is always quarter on quarter.
const QUARTER_ENDS = new Set(["03-31", "06-30", "09-30", "12-31"]);

const iso = (d: Date) => d.toISOString().slice(0, 10);
const fin = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);
const change = (now: number | null, before: number | null | undefined) => (fin(now) && fin(before) ? now - before : null);

/** The quarter end before a quarter end (YYYY-MM-DD): 2026-09-30 → 2026-06-30, 2026-03-31 → 2025-12-31. */
export function previousQuarterEnd(quarter: string): string {
  const y = Number(quarter.slice(0, 4));
  switch (quarter.slice(5)) {
    case "03-31":
      return `${y - 1}-12-31`;
    case "06-30":
      return `${y}-03-31`;
    case "09-30":
      return `${y}-06-30`;
    default:
      return `${y}-09-30`;
  }
}

/** The same quarter end a year before (YYYY-MM-DD): 2026-09-30 → 2025-09-30. */
export function yearBeforeQuarterEnd(quarter: string): string {
  return `${Number(quarter.slice(0, 4)) - 1}${quarter.slice(4)}`;
}

/**
 * Each company's latest quarter-end row and its change over the quarter-end row before. The change is
 * only over one quarter: when the row before is older (a quarter missing), there is no change. Pure.
 */
export function pickLatestQuarters(rows: HoldingRow[]): Map<string, Holding> {
  const byTicker = new Map<string, HoldingRow[]>();
  for (const r of rows) {
    if (!QUARTER_ENDS.has(iso(r.quarter).slice(5))) continue;
    const list = byTicker.get(r.ticker);
    if (list) list.push(r);
    else byTicker.set(r.ticker, [r]);
  }
  const out = new Map<string, Holding>();
  for (const [ticker, list] of byTicker) {
    list.sort((a, b) => b.quarter.getTime() - a.quarter.getTime());
    const [now, older] = list;
    // Only the quarter right before: a gap would make a two-quarter change read as one.
    const before = older && iso(older.quarter) === previousQuarterEnd(iso(now.quarter)) ? older : undefined;
    const yearAgo = list.find((r) => iso(r.quarter) === yearBeforeQuarterEnd(iso(now.quarter)));
    out.set(ticker, {
      quarter: iso(now.quarter),
      promoters: now.promoters,
      fii: now.fii,
      dii: now.dii,
      public: now.public,
      shareholders: now.shareholders,
      dPromoters: change(now.promoters, before?.promoters),
      dFii: change(now.fii, before?.fii),
      dDii: change(now.dii, before?.dii),
      dPromoters1y: change(now.promoters, yearAgo?.promoters),
      dFii1y: change(now.fii, yearAgo?.fii),
      dShareholders1y: fin(now.shareholders) && fin(yearAgo?.shareholders) && yearAgo.shareholders > 0 ? (now.shareholders / yearAgo.shareholders - 1) * 100 : null,
    });
  }
  return out;
}

async function load(tickers: string[]): Promise<Map<string, Holding>> {
  if (!tickers.length) return new Map();
  const rows = await prisma.shareholding.findMany({
    where: { company: { ticker: { in: tickers } }, quarter: { gte: new Date(Date.now() - LOOKBACK_MS) } },
    select: { quarter: true, promoters: true, fii: true, dii: true, public: true, shareholders: true, company: { select: { ticker: true } } },
  });
  return pickLatestQuarters(rows.map(({ company, ...r }) => ({ ...r, ticker: company.ticker })));
}

/** The latest quarter's shareholding per ticker (absent: none stored, as for REITs and InvITs). */
export function latestHoldings(tickers: string[]): Promise<Map<string, Holding>> {
  const list = [...new Set(tickers)].sort();
  return cached(`pro-holdings:${list.join(",")}`, TTL_MS, () => load(list));
}
