// Server side of the landing page's market block (components/landing/MarketPulse.tsx): the module
// tiles (sync, from the content), the period figures (the stored industry & policy basket returns
// the Baskets page's heatmap reads, the Nifty 50 and Sensex, FII / DII net per period) and the
// per-stock figures (each covered company's return for every period: its price figures from the
// company table, the same numbers the stock pop-up and the Pro tables show). The two async loaders
// never reject and never hold the page for long: the block renders at once and streams them in,
// showing "updating" for whatever isn't ready.
import { cached } from "@/lib/live/cache";
import type { ChartRange, PricePoint } from "@/lib/live/yahoo";
import { listSectors, findSupplierByTicker } from "@/lib/sector-content";
import { BENCHMARKS, indexSeriesFor } from "@/lib/sector-content/benchmarks";
import { basketSymbolChart, StoreUnreadable } from "@/lib/prices/store";
import { readBasketReturnsCached } from "@/lib/baskets/basket-returns";
import { listBasketUniverse, listIndustryBaskets } from "@/lib/baskets/industry";
import { figuresDay, lastTradingDay } from "@/lib/baskets/ideas-data";
import { detectOutlier } from "@/lib/baskets/outliers";
import { PERIODS, PERIOD_SRC, benchPeriodRet, type Period } from "@/lib/baskets/periods";
import { moverReturnsFromFigures, rankMoversByFilter, type MoverFilter, type MoverInput, type MoversByPeriod } from "@/lib/baskets/movers";
import { storedCashDays } from "@/lib/flows/query";
import { ensureFinancials } from "@/lib/financials/load";
import { memoByFinancials } from "@/lib/financials/store";
import { pulseDay, pulseFlowSums, type PulseFlows, type PulseIndex } from "./pulse";

const RANGES: ChartRange[] = [...new Set(PERIODS.map((p) => PERIOD_SRC[p].range))];

// ---------------------------------------------------------------- tiles

export type MarketTile = { slug: string; name: string; category: "sector" | "policy"; count: number };

/**
 * Every live industry and policy with listed stocks (the index left out): industries, then
 * policies, each A to Z, so the map keeps its layout whatever the period. Tiles are one size:
 * sized by combined market cap, the conglomerates (Reliance, the big lenders) made a few policies
 * and Real Estate the biggest tiles, which read as a claim about the industries that isn't true.
 */
export function marketTiles(): MarketTile[] {
  return listIndustryBaskets()
    .filter((b) => (b.category === "sector" || b.category === "policy") && b.stocks.length)
    .map((b) => ({ slug: b.slug, name: b.name, category: b.category as "sector" | "policy", count: b.stocks.length }))
    .sort((a, b) => (a.category === b.category ? a.name.localeCompare(b.name) : a.category === "sector" ? -1 : 1));
}

// ---------------------------------------------------------------- period figures

/** A covered index on the Indices tab: its own published return per period (not an equal-weight basket). */
export type IndexTile = { slug: string; name: string; ret: Partial<Record<Period, number>> };

/** The covered indices (the Nifty 50 first, then the rest A to Z), with the series each one's return is read from. */
export function coveredIndices(): { slug: string; name: string; symbol: string }[] {
  return listSectors()
    .filter((s) => s.category === "index" && !s.muted)
    .map((s) => ({ slug: s.slug, name: s.name, symbol: indexSeriesFor(s.slug).symbol }))
    .sort((a, b) => (a.slug === "nifty50" ? -1 : b.slug === "nifty50" ? 1 : a.name.localeCompare(b.name)));
}

export type MarketFigures = {
  /** The latest close the indices run to (the Nifty 50's last stored bar, never before the price figures' day), "YYYY-MM-DD". */
  asOf: string | null;
  /** Each module's equal-weight basket return, %, by period then slug (only periods stored and fresh). */
  byPeriod: Partial<Record<Period, Record<string, number>>>;
  indices: PulseIndex[];
  /** Every covered index's own return per period, for the Indices tab. */
  indexTiles: IndexTile[];
  flows: PulseFlows | null;
};

/**
 * An index's return per period. `upTo` ("YYYY-MM-DD", the block's day) cuts its closes there, so
 * every index on the Indices tab is measured over the same days as the Nifty 50 and the tiles, even
 * when one series has already stored a later close.
 */
const indexReturns = async (symbol: string, upTo?: string | null): Promise<Partial<Record<Period, number>>> => {
  const charts = new Map<ChartRange, PricePoint[] | null>();
  const cut = (pts: PricePoint[] | null | undefined) => (pts && upTo ? pts.filter((p) => p.t.slice(0, 10) <= upTo) : (pts ?? null));
  // An unreadable store throws (so the in-memory copy below isn't kept); a series with no chart is just blank.
  await Promise.all(
    RANGES.map(async (r) =>
      charts.set(r, cut((await basketSymbolChart(symbol, r).catch((e: unknown) => {
        if (e instanceof StoreUnreadable) throw e;
        return null;
      }))?.points)),
    ),
  );
  const out: Partial<Record<Period, number>> = {};
  for (const p of PERIODS) {
    const v = benchPeriodRet(charts.get(PERIOD_SRC[p].range) ?? null, p);
    if (v != null && Number.isFinite(v)) out[p] = v;
  }
  return out;
};

// The stored basket returns, from the shared cache their evening rebuild expires
// (baskets/basket-returns.ts BASKET_RETURNS_TAG), so the tiles show what the Baskets page shows.
async function storedReturns(): Promise<Partial<Record<Period, Record<string, number>>>> {
  const stored = await readBasketReturnsCached();
  const out: Partial<Record<Period, Record<string, number>>> = {};
  for (const [p, bySlug] of Object.entries(stored) as [Period, Record<string, { ret: number }>][])
    out[p] = Object.fromEntries(Object.entries(bySlug).map(([slug, f]) => [slug, f.ret]));
  return out;
}

/** The heatmap's and pulse line's figures. Never rejects: what can't be read is left out. */
export async function getMarketFigures(): Promise<MarketFigures> {
  // The block's day: the Nifty 50's last stored close. The index job (/api/prices/indices, 15:45 IST)
  // stores the indices' close before the stocks' top-up and its price figures, so the pulse line and
  // the Indices tab move to the day's close first; the movers and the heatmap keep the figures' day
  // until then. Never before the figures' day (a store read that fails or lags falls back to it).
  await ensureFinancials().catch(() => undefined);
  const asOf = pulseDay(figuresDay(), (await lastTradingDay().catch(() => null))?.slice(0, 10) ?? null);
  const returnsOf = (symbol: string) => cached(`landing:index2:${symbol}:${asOf}`, 30 * 60_000, () => indexReturns(symbol, asOf)).catch(() => ({}));
  const covered = coveredIndices();
  const [byPeriod, nifty, sensex, cash, indexRets] = await Promise.all([
    storedReturns().catch(() => ({})),
    returnsOf(BENCHMARKS.nifty50.symbol),
    returnsOf(BENCHMARKS.sensex.symbol),
    // The sums per period, from the /updates view's days (its cache, which the flows cron expires): not
    // cached again here, so the line always reads the same days as the Market cash flows card.
    storedCashDays()
      .then((days) =>
        days ? pulseFlowSums(days.map((d) => ({ day: d.day.toISOString().slice(0, 10), fiiNetCr: d.fiiNetCr, diiNetCr: d.diiNetCr, diiSource: d.diiSource }))) : null,
      )
      .catch(() => null),
    // The Nifty 50's own read is shared with the pulse line above (same cache key).
    Promise.all(covered.map((ix) => returnsOf(ix.symbol))),
  ]);
  return {
    asOf,
    byPeriod,
    indices: [
      { name: BENCHMARKS.nifty50.name, ret: nifty },
      { name: BENCHMARKS.sensex.name, ret: sensex },
    ],
    indexTiles: covered.map((ix, i) => ({ slug: ix.slug, name: ix.name, ret: indexRets[i] })),
    flows: cash,
  };
}

// ---------------------------------------------------------------- per-stock figures

export type MarketStocks = {
  /** The last close the figures run to (the price figures' day, f.pricesAsOf), "YYYY-MM-DD"; null before the first figures run. */
  asOf: string | null;
  /** The movers under each of the block's filters (every covered stock, industry stocks only, policy stocks only). */
  movers: Record<MoverFilter, MoversByPeriod>;
  /** Every covered company's name and return per period (PERIODS order, 2 dp, null where missing): the watchlist strip reads it. */
  stocks: Record<string, { n: string; r: (number | null)[] }>;
};

/** What the movers need per covered company: its name, home industry (never the index), its live industry and policy, and why it is one-off (if it is). */
const oneOff = (ticker: string): { oneOff?: string } => {
  const o = detectOutlier(findSupplierByTicker(ticker)?.f);
  return o ? { oneOff: o.reason || `${o.year} results look one-off` } : {};
};

function moverUniverse(): Omit<MoverInput, "ret">[] {
  const category = new Map(listSectors().map((s) => [s.slug, s.category]));
  const live = new Map(listSectors().filter((s) => !s.muted).map((s) => [s.slug, s.category ?? "sector"]));
  return listBasketUniverse().map((st) => ({
    ticker: st.ticker,
    name: st.name,
    industry: (st.industries.find((i) => category.get(i.slug) !== "index") ?? st.industries[0])?.name ?? "",
    sector: st.industries.find((i) => live.get(i.slug) === "sector")?.name,
    policy: st.industries.find((i) => live.get(i.slug) === "policy")?.name,
    // The rule-based screens' one-off rule (ideas-data.ts ideaStockInfo): ranked all the same, with a tag.
    ...oneOff(st.ticker),
  }));
}

// Each covered company's returns are its price figures as the company table carries them (f.priceRet:
// the price store's figures, worked out to one last close after the daily top-up and read with the
// table), so the movers, the watchlist strip, the stock pop-up and the Pro tables show one number per
// stock and period. Nothing is read per stock here: the table is already loaded, so the lists are
// ranked in memory, once per table load (memoByFinancials), and never wait on prices. Before the first
// figures run no company has them: every period ranks too few companies and reads "updating".
const stocksFromTable = memoByFinancials((): MarketStocks => {
  const rows: MoverInput[] = moverUniverse().map((u) => ({ ...u, ret: moverReturnsFromFigures(findSupplierByTicker(u.ticker)?.f?.priceRet) }));
  const stocks: MarketStocks["stocks"] = {};
  for (const r of rows) stocks[r.ticker] = { n: r.name, r: PERIODS.map((p) => (r.ret[p] != null ? Math.round(r.ret[p]! * 100) / 100 : null)) };
  return { asOf: figuresDay(), movers: rankMoversByFilter(rows), stocks };
});

/**
 * The movers and watchlist figures to the price figures' last close, or null when the company table
 * can't be read. Never rejects. A period with too few companies with a figure is null inside (the
 * block shows "updating" for it).
 */
export async function getMarketStocks(): Promise<MarketStocks | null> {
  try {
    await ensureFinancials();
    return stocksFromTable();
  } catch (e) {
    console.warn("[landing] market stocks:", e instanceof Error ? e.message : e);
    return null;
  }
}

/**
 * The landing cron's check (api/landing/refresh, after the price store's top-up and figures): loads
 * the company table with the day's figures and ranks the movers, so the first visitor's page has
 * them. `day` is the figures' day, `store` the price store's last Nifty 50 close; `done` once the 1D
 * lists are ranked and the figures have caught up with the store (a figures run that failed or
 * hasn't happened yet leaves the movers a day behind, which the cron reports as degraded).
 */
export async function warmMarketStocks(): Promise<{ day: string | null; store: string | null; done: boolean }> {
  const [got, store] = await Promise.all([getMarketStocks(), lastTradingDay().catch(() => null)]);
  const day = got?.asOf ?? null;
  const caughtUp = !!day && (!store || day >= store.slice(0, 10));
  return { day, store: store?.slice(0, 10) ?? null, done: !!got?.movers.all["1D"] && caughtUp };
}
