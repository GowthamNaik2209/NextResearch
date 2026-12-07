// The closed-day industry spotlight: one live industry or policy module with its figures as of the
// covered date. Reads only (basket returns, price store, company table, stored headlines and filings);
// the picking and arithmetic live in stories.ts and are tested there.
import { prisma } from "@/lib/prisma";
import { ensureFinancials } from "@/lib/financials/load";
import { readBasketReturns } from "@/lib/baskets/basket-returns";
import { companyFinancials, getSector, listSectors } from "@/lib/sector-content";
import { CORE_CENTRALITY, listCompanyMetrics } from "@/lib/sector-content/insights";
import { companySlug, getCompanyPage } from "@/lib/sector-content/companies";
import type { FilingType } from "@/lib/filings/classify";
import { sizeOf } from "./sizing";
import { highInLastSessions, largestBy, monthMovePct, rankStories, spotlightOrder, spotlightReturns, type StoryCandidate } from "./stories";
import type { SizedFiling, SpotlightPart } from "./types";

const WEEK_MS = 7 * 86_400_000;
const FY = 2026;

/** The live industry and policy modules (not index, not muted) in rotation order. */
export function spotlightSlugs(): string[] {
  return spotlightOrder(listSectors().filter((s) => !s.muted && s.category !== "index").map((s) => s.slug));
}

/** Slugs whose stored basket return over 1M exists (the rotation skips the rest). */
export async function slugsWith1M(): Promise<Set<string>> {
  const all = await readBasketReturns(prisma);
  return new Set(Object.keys(all["1M"] ?? {}));
}

/** The company page slug, or null when /company/<slug> does not exist. */
const pageSlug = (ticker: string) => (getCompanyPage(companySlug(ticker)) ? companySlug(ticker) : null);

const day = (d: Date) => d.toISOString().slice(0, 10);

export async function buildSpotlight(slug: string, asOf: string): Promise<SpotlightPart> {
  await ensureFinancials();
  const sector = getSector(slug);
  const asOfDate = new Date(`${asOf}T00:00:00Z`);
  const weekAgo = new Date(asOfDate.getTime() - WEEK_MS);

  const cos = listCompanyMetrics().filter((c) => c.sectorSlug === slug && c.centrality >= CORE_CENTRALITY);
  const top = largestBy(cos, 5);
  const tickers = cos.map((c) => c.ticker);

  const [returns, bars] = await Promise.all([
    readBasketReturns(prisma),
    prisma.priceBar.findMany({
      where: { key: { in: tickers }, day: { gte: new Date(asOfDate.getTime() - 400 * 86_400_000), lte: asOfDate } },
      orderBy: { day: "asc" },
      select: { key: true, day: true, close: true, high: true, low: true, volume: true },
    }),
  ]);
  const byTicker = new Map<string, { day: string; close: number; high: number | null; low: number | null; volume: number | null }[]>();
  for (const b of bars) (byTicker.get(b.key) ?? byTicker.set(b.key, []).get(b.key)!).push({ ...b, day: day(b.day) });

  const [heads, filings] = await Promise.all([
    prisma.storedHeadline.findMany({ where: { ticker: { in: tickers }, publishedAt: { gt: weekAgo, lte: new Date(asOfDate.getTime() + 86_400_000) } } }),
    prisma.storedFiling.findMany({ where: { ticker: { in: tickers }, filedAt: { gt: weekAgo, lte: new Date(asOfDate.getTime() + 86_400_000) } }, orderBy: { filedAt: "desc" } }),
  ]);
  const metric = new Map(cos.map((c) => [c.ticker, c]));
  const cands: StoryCandidate[] = heads.map((h) => ({
    kind: "headline",
    ticker: h.ticker,
    industry: slug,
    text: h.headline,
    source: h.source,
    url: h.url,
    ts: h.publishedAt.getTime(),
    mcapCr: metric.get(h.ticker)?.mcapCr ?? null,
    sizePctOfRevenue: null,
    outlets: 1,
    movePct: null,
    companyName: metric.get(h.ticker)?.name ?? null,
    companySlug: pageSlug(h.ticker),
  }));
  const sized: SizedFiling[] = filings
    .filter((f) => f.type !== "other")
    .slice(0, 6)
    .map((f) => {
      const m = metric.get(f.ticker);
      const np = companyFinancials(f.ticker)?.np?.slice(-1)[0] ?? null;
      const size = sizeOf(
        { type: f.type as FilingType, subject: f.subject, summary: f.summary, valueCr: f.valueCr },
        { revenueCr: m?.revenueCr ?? null, netProfitCr: np, mcapCr: m?.mcapCr ?? null, close: null, fy: FY },
      );
      return {
        key: f.key,
        ticker: f.ticker,
        companyName: m?.name ?? f.ticker,
        slug: pageSlug(f.ticker) ?? "",
        sectorSlug: slug,
        type: f.type,
        subject: f.subject,
        summary: f.summary,
        url: f.url,
        filedAt: f.filedAt.toISOString(),
        valueCr: f.valueCr,
        ...size,
        lateOn: null,
      };
    });

  return {
    slug,
    name: sector?.name ?? slug,
    asOf,
    returns: spotlightReturns(returns, slug),
    largest: top.map((c) => ({
      ticker: c.ticker,
      name: c.name,
      slug: pageSlug(c.ticker) ?? "",
      marketCapCr: c.mcapCr,
      monthPct: monthMovePct(byTicker.get(c.ticker) ?? [], asOf),
      revenueGrowthPct: c.revGrowthPct,
    })),
    highsThisWeek: tickers.filter((t) => highInLastSessions(byTicker.get(t) ?? [], asOf)).sort(),
    headlines: rankStories(cands, 5),
    filings: sized,
  };
}
