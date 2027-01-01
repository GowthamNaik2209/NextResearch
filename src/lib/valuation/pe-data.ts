// Server side of "P/E in context" (./pe-context.ts): the stock's own month-end P/E history from the
// price store's five years of closes, plus today's P/E and its primary industry's median from the
// company table (read fresh, so they move with each published refresh). Callers await
// ensureFinancials() first.
import { basketChart, StoreUnreadable } from "@/lib/prices/store";
import { rebuildSoon } from "@/lib/backstop";
import { companyFinancials, getSector } from "@/lib/sector-content";
import { companySlug, getCompanyPage, primaryIndustry } from "@/lib/sector-content/companies";
import { basketStock, getIndustryBasket, listBasketUniverse } from "@/lib/baskets/industry";
import { companyKind } from "@/lib/financials/kinds";
import { isReit } from "@/components/stock/merge";
import { parseCrore } from "@/lib/sector-content/core";
import { MIN_INDEX_PEERS, MIN_PEERS, historyOf, medianOf, peHistory, peSamples, type PeContext, type PeHistory, type PeIndustry, type PeSample } from "./pe-context";

/** The company table's price label ("Rs 395") as a number. */
const tablePrice = (s: string | null | undefined) => {
  const n = parseFloat((s ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};

// Worked out on each ask from the store's closes, which are already kept: in memory, else in Next's
// shared data cache that the daily top-up expires (prices/store.ts). So the history moves to a new
// close with every other price figure, and the month-end sampling (a few dozen points) costs nothing.
// Not kept in a shared cache of its own: an unstable_cache around this read would skip the store's
// (an unstable_cache inside another one bypasses it, Next's isNestedUnstableCache), so every first ask
// would read the stock's five years from the database instead of the shared copy. No prices, or a
// store that couldn't be read just now (StoreUnreadable), throws: historyFor leaves the history out
// for a few minutes.
async function readHistory(ticker: string, mcapCr: number, np: (number | null)[], price: number | null): Promise<PeHistory | null> {
  const pts = (await basketChart(ticker, "5Y"))?.points;
  if (!pts?.length) throw new Error(`no price history for ${ticker}`);
  return peHistory(pts, mcapCr, np, price);
}

// After a miss an instance leaves a stock's P/E history out for a few minutes rather than read its
// prices again on every view (a stock with no prices at all would otherwise be read each time). A store
// that couldn't be read just now is asked again sooner: its pause after a slow read lasts a minute.
const MISS_RETRY_MS = 5 * 60 * 1000;
const UNREADABLE_RETRY_MS = 60 * 1000;
const missedUntil = new Map<string, { at: number; unreadable: boolean }>();

async function historyFor(ticker: string, mcapCr: number, np: (number | null)[], price: number | null): Promise<PeHistory | null> {
  const missed = missedUntil.get(ticker);
  if (missed && missed.at > Date.now()) {
    if (missed.unreadable) await rebuildSoon();
    return null;
  }
  try {
    const got = await readHistory(ticker, mcapCr, np, price);
    missedUntil.delete(ticker);
    return got;
  } catch (e) {
    const unreadable = e instanceof StoreUnreadable;
    missedUntil.set(ticker, { at: Date.now() + (unreadable ? UNREADABLE_RETRY_MS : MISS_RETRY_MS), unreadable });
    // A company page built without it isn't kept until the next figures.
    if (unreadable) await rebuildSoon();
    return null;
  }
}

/** The peers' names for a lender or an insurer, compared with its own kind across industries. */
const GROUP_NAME = { lender: "Covered lenders", insurer: "Covered insurers" } as const;

/**
 * The covered stocks the company's P/E is compared with: those in its primary industry
 * (primaryIndustry), or, for a company that falls back to the Nifty 50, those in its bracket of the
 * index, with the fewest needed for a median. A lender or an insurer (financials/kinds.ts) is compared
 * with every covered company of its own kind instead: a state lender's P/E beside cable makers', or an
 * insurer's beside banks', says nothing.
 */
export function pePeers(ticker: string): { slug: string; name: string; bracket: boolean; group?: "lender" | "insurer"; peers: { ticker: string; name: string; pe: number | null }[]; min: number } | null {
  const page = getCompanyPage(companySlug(ticker));
  if (!page) return null;
  const kind = companyKind(ticker);
  if (kind !== "operating") {
    const peers = listBasketUniverse()
      .filter((s) => companyKind(s.ticker) === kind)
      .map((s) => ({ ticker: s.ticker, name: s.name, pe: s.pe }));
    return { slug: kind, name: GROUP_NAME[kind], bracket: false, group: kind, peers, min: MIN_PEERS };
  }
  const a = primaryIndustry(page);
  const basket = getIndustryBasket(a.sectorSlug);
  if (!basket) return null;
  const all = basket.stocks.map((s) => ({ ticker: s.ticker, name: s.name, pe: s.pe }));
  if (getSector(a.sectorSlug)?.category !== "index") return { slug: basket.slug, name: basket.name, bracket: false, peers: all, min: MIN_PEERS };
  const inBracket = (t: string) => !!getCompanyPage(companySlug(t))?.appearances.some((b) => b.sectorSlug === a.sectorSlug && b.zoneId === a.zoneId);
  return { slug: basket.slug, name: `${a.zoneLabel} (${basket.name})`, bracket: true, peers: all.filter((s) => inBracket(s.ticker)), min: MIN_INDEX_PEERS };
}

// A REIT's or InvIT's P/E isn't a valuation (REIT_NOTE), so it stays out of the median too.
const peerPes = (home: NonNullable<ReturnType<typeof pePeers>>) => home.peers.filter((s) => !isReit(s.ticker)).map((s) => s.pe).filter((v): v is number => v != null);

/** The median P/E of those covered stocks that have one (pePeers' minimum needed). */
export function industryPe(ticker: string): PeIndustry | null {
  const home = pePeers(ticker);
  if (!home) return null;
  const pes = peerPes(home);
  const median = medianOf(pes);
  return median != null && pes.length >= home.min ? { slug: home.slug, name: home.name, median, n: pes.length, ...(home.group ? { group: home.group } : {}) } : null;
}

/** When there is no median for want of peers with a P/E (Adani Ports' two-stock Nifty 50 bracket): how many there are. */
export function fewPeers(ticker: string): PeContext["fewPeers"] {
  const home = pePeers(ticker);
  if (!home) return null;
  const n = peerPes(home).length;
  return n < home.min ? { name: home.name, n, min: home.min, ...(home.group ? { group: home.group } : {}) } : null;
}

/** Everything the method page's worked example shows for one stock: each month-end sample and each peer. */
export type PeWorking = {
  pe: number | null;
  mcapCr: number | null;
  /** The company table's price, which its market cap is at (the share count is worked from it). */
  price: number | null;
  lastClose: number | null;
  lastDay: string | null;
  samples: PeSample[];
  history: PeHistory | null;
  industry: PeIndustry | null;
  homeName: string | null;
  /** Fewest peers with a P/E needed for the median. */
  minPeers: number;
  /** The peers are a bracket of the Nifty 50, not an industry. */
  bracket: boolean;
  /** A lender or an insurer: the peers are covered companies of its own kind. */
  group?: "lender" | "insurer";
  peers: { ticker: string; name: string; pe: number | null }[];
};

export async function peWorking(ticker: string): Promise<PeWorking | null> {
  const f = companyFinancials(ticker);
  const stock = basketStock(ticker);
  if (!f || !stock) return null;
  const mcap = parseCrore(f.mcap);
  const pts = (await basketChart(ticker, "5Y").catch(() => null))?.points ?? [];
  const price = tablePrice(f.price);
  const samples = peSamples(pts, mcap, f.np, price);
  const home = pePeers(ticker);
  return {
    pe: stock.pe,
    mcapCr: mcap,
    price,
    lastClose: pts.at(-1)?.c ?? null,
    lastDay: pts.at(-1)?.t ?? null,
    samples,
    history: historyOf(samples),
    industry: industryPe(ticker),
    homeName: home?.name ?? null,
    minPeers: home?.min ?? MIN_PEERS,
    bracket: home?.bracket ?? false,
    ...(home?.group ? { group: home.group } : {}),
    peers: (home?.peers ?? []).slice().sort((a, b) => (a.pe ?? Infinity) - (b.pe ?? Infinity)),
  };
}

/** Null for an unknown ticker or a REIT (P/E isn't meaningful for a trust). */
export async function peContext(ticker: string): Promise<PeContext | null> {
  const f = companyFinancials(ticker);
  const stock = basketStock(ticker);
  if (!f || !stock || isReit(ticker)) return null;
  const mcap = parseCrore(f.mcap);
  const history = mcap && f.np?.length ? await historyFor(ticker, mcap, f.np, tablePrice(f.price)) : null;
  const kind = companyKind(ticker);
  const industry = industryPe(ticker);
  return { ...(kind !== "operating" ? { group: kind } : {}), pe: stock.pe, history, industry, fewPeers: industry ? null : fewPeers(ticker) };
}
