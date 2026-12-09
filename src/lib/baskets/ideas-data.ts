// Server side of the basket ideas: each listed stock's price figures (the company table's f.priceRet,
// the same returns the stock pop-up shows) and its stored five-year closes (for the 2-year return and
// the listing day, which the figures don't carry), turned into the day's price facts and run through
// the idea rules (ideas.ts). The lists are kept in Next's data cache, shared by every server instance,
// per price-figures day and company-table date, so they move with each trading day's figures.
import { unstable_cache } from "next/cache";
import { after } from "next/server";
import { listSectors, companyLinkKey, companyLinkExposure, findSupplierByTicker, strengthPoints } from "@/lib/sector-content";
import { dataAsOf } from "@/lib/sector-content/insights";
import { HISTORY_FROM, type ChartRange } from "@/lib/live/yahoo";
import { basketSymbolChart, batchedBasketCharts, StoreUnreadable } from "@/lib/prices/store";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { listBasketUniverse } from "./industry";
import { ensureFinancials } from "@/lib/financials/load";
import { listFinancials } from "@/lib/financials/store";
import { companyKind } from "@/lib/financials/kinds";
import { cached } from "@/lib/live/cache";
import { backtestBasket, byDeadline, pricesPending } from "./run";
import { heldStrategy } from "./strategy";
import { detectOutlier } from "./outliers";
import { buildIdeas, priceStat, themeFootprint, withBacktestReturns, type Idea, type IdeaBacktest, type IdeaStockInfo, type PriceSnapshot, type PriceStat } from "./ideas";

const CONCURRENCY = 10;
// Below this share of stocks with stored closes read the day's run is treated as an outage: it
// throws, so the last good lists are served instead of thin ones.
const MIN_COVERAGE = 0.6;
// Rule-based baskets are re-ranked once a day (owner's call, Oct 2026): the lists with each trading
// day's price figures (getIdeas' key), the cards' figures kept for a day per list.
const REVALIDATE_SECONDS = 24 * 60 * 60;

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

/** What the rules need from the maps, per listed stock. */
export function ideaStockInfo(): IdeaStockInfo[] {
  // Each stock's strongest place in a layer with only one or two listed suppliers.
  const scarce = new Map<string, NonNullable<IdeaStockInfo["scarce"]>>();
  // An index's industries hold every big company in them, not a scarce supplier: left out.
  for (const s of listSectors().filter((x) => !x.muted && x.category !== "index")) {
    for (const z of s.zones) {
      const listed = new Map<string, number>();
      for (const link of z.suppliers) {
        const t = s.suppliers[companyLinkKey(link)]?.listed ? s.suppliers[companyLinkKey(link)]?.f?.ticker : undefined;
        if (!t) continue;
        // The site's one link-strength scale (a link with no rating counts as high, as everywhere else).
        listed.set(t, Math.max(listed.get(t) ?? 0, strengthPoints(companyLinkExposure(link).exposureStrength)));
      }
      if (listed.size === 0 || listed.size > 2) continue;
      for (const [t, strength] of listed) {
        if (strength < 2) continue;
        const prev = scarce.get(t);
        if (!prev || listed.size < prev.listed || (listed.size === prev.listed && strength > prev.strength)) {
          scarce.set(t, { listed: listed.size, strength, layer: z.label, industry: s.name });
        }
      }
    }
  }
  const categoryOf = new Map(listSectors().map((x) => [x.slug, x.category]));
  return listBasketUniverse().map((st) => {
    const f = findSupplierByTicker(st.ticker)?.f;
    // The company table's snapshot (kpi is [pe, bookValue, divYield, roce, roe, faceValue]).
    const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
    // Industries and policies as /connections counts them: the Nifty 50 is neither.
    const footprint = themeFootprint(st.industries.map((i) => i.slug), (slug) => categoryOf.get(slug));
    return {
      ticker: st.ticker,
      name: st.name,
      mcapCr: st.mcapCr,
      roce: num(f?.kpi?.[3]),
      pe: num(f?.kpi?.[0]),
      book: num(f?.kpi?.[1]),
      roe: num(f?.kpi?.[4]),
      // Lender or insurer: the ROCE and margin screens skip it; its own screens read its block.
      kind: f?.kind ?? companyKind(st.ticker),
      nnpa: num(f?.lender?.nnpa),
      insurer: f?.insurer ? { vnbMargin: num(f.insurer.vnbMargin), pev: num(f.insurer.pev), fresh: f.insurer.fresh } : null,
      rev: f?.rev ?? undefined,
      np: f?.np ?? undefined,
      outlier: !!detectOutlier(f),
      trust: /\b(REIT|InvIT)\b|Trust\b/i.test(st.name),
      industries: footprint.industries,
      policies: footprint.policies,
      notIpo: /\b(REIT|InvIT)\b|Trust\b/i.test(st.name) || st.ticker in HISTORY_FROM || DEMERGED_LISTINGS.has(st.ticker),
      scarce: scarce.get(st.ticker) ?? null,
    };
  });
}

/**
 * Covered companies that listed through a demerger in the past two years, not an IPO: Recent listings
 * ("demergers left out") skips them. Their shares went to the parent's holders, so a return "since
 * listing" is not an IPO investor's.
 */
export const DEMERGED_LISTINGS: ReadonlySet<string> = new Set([
  "ITCHOTELS", // from ITC, Jan 2025
  "RAYMONDLSL", // Raymond Lifestyle, from Raymond, Sep 2024
  "RAYMONDREL", // Raymond Realty, from Raymond, 2025
  "ABLBL", // Aditya Birla Lifestyle Brands, from ABFRL, Jun 2025
  "ENRIN", // Siemens Energy India, from Siemens, Jun 2025
  "TMCV", // Tata Motors' commercial vehicles, Nov 2025
  "SKFINDUS", // SKF India (Industrial), from SKF India, Dec 2025
  "KWIL", // Kwality Wall's, from Hindustan Unilever
  "VAML", "VOGL", "VISL", "VEDPOWER", // the Vedanta demerger, 2026
]);

// How long one build spends fetching histories. All ~260 at once can outlast the function's 60s
// (Yahoo slow or rate-limiting, Screener fallbacks), and a build cut off by the limit used to lose
// everything it had fetched, so every later visit started over and was cut off again (Vercel
// "Task timed out after 60 seconds" on the idea pages). Past this the build stops, the histories it
// has stay in the cache below, and the next visit carries on from there.
const SNAPSHOT_BUDGET_MS = 30_000;

// Each stock's five-year closes as basketChart answers them; a new day's misses are read in batches
// (prices/store.ts batchedBasketCharts), not a query per stock.
const historyChart = batchedBasketCharts("5Y");

/**
 * A stock's five-year closes for one trading day's lists, kept one by one in the shared cache
 * (every instance reads it). Keyed by the day, so a new day fetches afresh rather than serving
 * yesterday's copy. No prices is kept too (null), so a stock that fails doesn't cost every later
 * build another timeout (the lists leave it out, as they always did); it is re-asked after a few
 * hours in case it was a blip. A store that couldn't be read is never kept (it throws). Only ever called outside another unstable_cache (getIdeas builds
 * outside its own, below): nested, Next would skip this cache and read every history again.
 */
const dayHistory = unstable_cache(
  // `day` is only part of the cache key.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async (ticker: string, day: string): Promise<{ t: string; c: number }[] | null> => {
    // An unreadable store (a slow read, the gate paused) throws, so it isn't kept as "no prices" for hours.
    const pts = (await historyChart(ticker).catch((e: unknown) => {
      if (e instanceof StoreUnreadable) throw e;
      return null;
    }))?.points;
    return pts && pts.length >= 2 ? pts : null;
  },
  ["basket-ideas-history-5y-v2"],
  { revalidate: 3 * 60 * 60 },
);

/**
 * The day's price facts: each stock's price figures from the company table (needs ensureFinancials)
 * and its stored closes to `day`. A stock with neither is left out.
 */
async function priceSnapshot(day: string): Promise<PriceSnapshot> {
  const tickers = listBasketUniverse().map((s) => s.ticker);
  const deadline = Date.now() + SNAPSHOT_BUDGET_MS;
  let cut = false;
  // A fetch still running at the deadline isn't waited for; it carries on and fills the cache.
  const charts = await mapLimit(tickers, CONCURRENCY, async (t) => {
    if (Date.now() >= deadline) {
      cut = true;
      return null;
    }
    // Still loading at the deadline isn't "no prices": the build is cut short.
    return byDeadline(dayHistory(t, day).catch(() => null), deadline, () => void (cut = true));
  });
  // Cut short: thrown, so no list is built from part of the stocks; the histories fetched so far are
  // kept, and the next build finishes the rest.
  if (cut) throw new Error("basket ideas: price histories still loading, carrying on next visit");
  // The closes are measured to the figures' day, so the 2-year return ends on the same close as the others.
  const now = Date.parse(`${day}T00:00:00Z`);
  const stats: Record<string, PriceStat> = {};
  let read = 0;
  tickers.forEach((t, i) => {
    if (charts[i]) read++;
    const st = priceStat(charts[i], now, findSupplierByTicker(t)?.f?.priceRet);
    if (st) stats[t] = st;
  });
  if (read < tickers.length * MIN_COVERAGE) throw new Error(`basket ideas: prices for only ${read} of ${tickers.length} stocks`);
  return { asOf: day, stats };
}

/**
 * Fills the day's price histories ahead of the first visitor (the evening cron, after the price
 * store's top-up and its figures), then builds and keeps the lists. With ~700 covered stocks a cold
 * day's histories take minutes to read, longer than one visit's budget, so without this the first
 * visits of a day would each be cut short (and serve the last lists this server built) until enough
 * of them had filled the cache.
 */
export async function warmIdeas(deadline: number): Promise<{ histories: number; of: number; built: boolean }> {
  await ensureFinancials();
  const tickers = listBasketUniverse().map((s) => s.ticker);
  const day = (await rankedDay()) ?? new Date().toISOString().slice(0, 10);
  let done = 0;
  await mapLimit(tickers, CONCURRENCY, async (t) => {
    if (Date.now() >= deadline) return;
    await dayHistory(t, day).catch(() => null);
    done++;
  });
  if (done < tickers.length || Date.now() >= deadline) return { histories: done, of: tickers.length, built: false };
  const built = await getIdeas().then(() => true, () => false);
  return { histories: done, of: tickers.length, built };
}

/**
 * The price store's last Nifty 50 close (its last daily bar). What the Pro tables key their readings
 * on and the landing falls back to before the price figures' first run.
 */
export async function lastTradingDay(): Promise<string | null> {
  const pts = (await basketSymbolChart(BENCHMARKS.nifty50.symbol, "1M").catch(() => null))?.points;
  return pts?.length ? pts[pts.length - 1].t : null;
}

/**
 * The day every price figure runs to ("YYYY-MM-DD", f.pricesAsOf: the Nifty 50's last stored close
 * when the figures were worked out), or null before their first run or with no company table loaded.
 */
export function figuresDay(): string | null {
  try {
    for (const f of listFinancials()) if (f.pricesAsOf) return f.pricesAsOf;
  } catch {
    // The company table isn't loaded: no figures to date.
  }
  return null;
}

/**
 * The day the lists are ranked on: the price figures' day, not the hour the lists were built (a
 * rebuild after midnight on yesterday's closes still says yesterday). Before the figures' first run,
 * the price store's last Nifty 50 close. Needs ensureFinancials.
 */
async function rankedDay(): Promise<string | null> {
  return figuresDay() ?? (await lastTradingDay().catch(() => null))?.slice(0, 10) ?? null;
}

export type IdeasPayload = { asOf: string; ideas: Idea[] };

/** The cache tag on the cards' figures (financials/auto.ts marks it stale on a publish). */
export const IDEAS_TAG = "basket-ideas";

async function buildPayload(day: string): Promise<IdeasPayload> {
  const snap = await priceSnapshot(day);
  return { asOf: snap.asOf, ideas: buildIdeas(ideaStockInfo(), snap, Date.parse(snap.asOf)) };
}

// Outside a Next server (a script) unstable_cache has no cache and throws: build without it.
const noNextCache = (e: unknown) => e instanceof Error && e.message.includes("incrementalCache missing");

// The finished lists, kept in the shared data cache. They are never BUILT inside unstable_cache: an
// unstable_cache called inside another one skips the shared cache (Next's isNestedUnstableCache), so
// every stock's history (dayHistory) and the price store's own caches would be read again from the
// database on each build, and a build cut short would keep nothing. So the build runs outside (as the
// Pro tables' does, protables/build.ts), and this cache only stores what it hands over: its callback
// answers the lists being stored (`handing`) and throws NotKept otherwise, which makes a lookup a
// plain read that stores nothing. The key holds the day the lists are ranked on (the price figures'
// day) and the company table's date, so the evening's figures or a newly published table is a new
// entry; with no clock and no tag an entry never goes stale, so Next never re-runs the callback.
class NotKept extends Error {}
const handing = new Map<string, IdeasPayload>();
const handKey = (day: string, figures: string) => `${day}|${figures}`;
const keptIdeas = unstable_cache(
  async (day: string, figures: string): Promise<IdeasPayload> => {
    const data = handing.get(handKey(day, figures));
    if (!data) throw new NotKept();
    return data;
  },
  // v17: ranked on the price figures (f.priceRet), kept per figures day and company-table date.
  ["basket-ideas-v17"],
  { revalidate: false },
);

// The last lists this server built or read: served while a new day's build is still cut short
// (its histories loading), rather than no lists at all.
let lastGood: IdeasPayload | null = null;

/** The day's ideas, from the shared cache; built (and kept) on the first ask for a new day or table. */
export async function getIdeas(): Promise<IdeasPayload> {
  await ensureFinancials();
  const day = await rankedDay();
  if (!day) throw new Error("basket ideas: no day to rank on (no price figures and no stored Nifty 50)");
  const figures = dataAsOf();
  try {
    return (lastGood = await keptIdeas(day, figures));
  } catch (e) {
    if (noNextCache(e)) return buildPayload(day);
    if (!(e instanceof NotKept)) throw e;
  }
  const key = handKey(day, figures);
  let data: IdeasPayload;
  try {
    // One build per server at a time for a day: the asks meanwhile share it.
    data = await cached(`ideas:build:${key}`, 5 * 60_000, () => buildPayload(day));
  } catch (e) {
    if (!lastGood) throw e;
    console.warn("[ideas] serving the last lists while the day's build carries on:", e instanceof Error ? e.message : e);
    return lastGood;
  }
  handing.set(key, data);
  try {
    await keptIdeas(day, figures);
  } catch (e) {
    // Not stored (the data cache refused it): the answer still goes out; the next ask builds again.
    console.warn("[ideas] lists built but not kept", e instanceof Error ? e.message : e);
  } finally {
    handing.delete(key);
  }
  return (lastGood = data);
}

/** One idea, with its card's figures and order (its page lists the stocks as the card does). */
export async function getIdea(id: string): Promise<{ asOf: string; idea: Idea } | null> {
  const { asOf, ideas } = await getIdeas();
  const idea = ideas.find((i) => i.id === id);
  if (!idea) return null;
  // Its own backtest, as before (cached per server for minutes). Reading the cards' shared daily
  // cache from the page render hung on Vercel (every idea page timed out), so the page doesn't.
  const bt = await ideaBacktest(idea);
  const [withRet] = withBacktestReturns([idea], { [idea.id]: bt });
  return { asOf, idea: withRet };
}

// Backtests run at once while the cards' figures load (each fetches up to 8 price histories at a time).
const BACKTEST_CONCURRENCY = 3;

/** What an idea's backtest reads: its stocks, the range its page opens on, and whether stocks join at listing. */
type BacktestOf = Pick<Idea, "stocks" | "range" | "joinAtListing">;

/**
 * Each idea's card figure, from the backtest its page runs (same function, range and weighting:
 * equal, held), worked out once a day and kept per idea in the shared cache (keyed by the lists'
 * date, the idea and its list), so every visit and every server instance reads it at once. They used
 * to run on every request, and all of them together can outlast a request's 60s on a cold server; one
 * by one, a run cut short keeps the ideas it finished. A failed backtest isn't kept. The list comes in
 * as arguments rather than from getIdeas: read inside this cache, getIdeas' own cache would be skipped
 * (nested unstable_cache) and every card would build the whole set of lists again.
 */
const ideaFigure = unstable_cache(
  async (asOf: string, id: string, tickers: string, range: ChartRange, joinAtListing: boolean): Promise<IdeaBacktest> => {
    const stocks = tickers ? tickers.split(",").map((ticker) => ({ ticker, stat: "" })) : [];
    // Kept for the day only when no stock's prices were still loading.
    const bt = stocks.length ? await ideaBacktest({ stocks, range, joinAtListing }, true) : null;
    if (!bt) throw new Error(`no backtest for idea ${id} (${asOf})`);
    return bt;
  },
  // v4: the list comes in as arguments (no getIdeas read inside the cache).
  ["basket-ideas-backtest-v4"],
  { revalidate: REVALIDATE_SECONDS, tags: [IDEAS_TAG] },
);
const dailyBacktest = (asOf: string, idea: Idea) =>
  ideaFigure(asOf, idea.id, idea.stocks.map((s) => s.ticker).join(","), idea.range, !!idea.joinAtListing).catch(() => null);

// How long the cards wait for figures not cached yet; the rest come on the next visit.
const CARDS_WAIT_MS = 8_000;

/** The day's ideas with each card's figure (see ideaFigure); `complete` is false while some are still being worked out. */
export async function getIdeasWithReturns(): Promise<IdeasPayload & { complete: boolean }> {
  const { asOf, ideas } = await getIdeas();
  const got: Record<string, IdeaBacktest | null> = {};
  const queue = [...ideas];
  const work = Promise.all(
    Array.from({ length: BACKTEST_CONCURRENCY }, async () => {
      for (let idea = queue.shift(); idea; idea = queue.shift()) got[idea.id] = await dailyBacktest(asOf, idea);
    }),
  );
  const done = await Promise.race([work.then(() => true), new Promise<false>((r) => setTimeout(() => r(false), CARDS_WAIT_MS))]);
  if (!done)
    try {
      after(() => work);
    } catch {
      // Outside a request: nothing to keep alive.
    }
  return { asOf, ideas: withBacktestReturns(ideas, { ...got }), complete: done && ideas.every((i) => got[i.id]) };
}

/** `complete`: null when a stock's prices were still loading, rather than a figure from the others. */
async function ideaBacktest(idea: BacktestOf, complete = false): Promise<IdeaBacktest | null> {
  const bt = await backtestBasket(
    idea.stocks.map((s) => s.ticker),
    idea.range,
    heldStrategy(),
    { joinLate: !!idea.joinAtListing },
  ).catch(() => null);
  if (complete && bt && pricesPending(bt)) return null;
  const pts = bt?.points ?? [];
  // Measured as the page's return card measures the same series.
  return pts.length < 2 ? null : { ret: (pts[pts.length - 1].c / pts[0].c - 1) * 100, holdings: bt!.holdings };
}
