// What a signal backtest runs on (docs/SIGNALS.md section 4): one covered stock, an industry's
// basket ("industry:<slug>", every listed stock mapped in it) or one of the user's own baskets (its
// id). Server only: an own basket is read from the database, and only by its owner. A basket comes
// with its saved weighting: an own basket's as stored, an industry basket's equal (its page's).
import { prisma } from "@/lib/prisma";
import { EQUAL, type SignalWeighting } from "./weighting";
import { basketStock, getIndustryBasket, isBroadIndex, listBasketUniverse, listIndustryBaskets, type IndustryBasket } from "@/lib/baskets/industry";

export type Scope = "stock" | "basket";
export type Target = { scope: Scope; target: string; name: string; tickers: string[]; weighting: SignalWeighting };

export type TargetChoices = {
  stocks: { ticker: string; name: string }[];
  industries: { target: string; name: string; size: number }[];
  /** `weighting`: the basket's saved one, the tester's default; Custom can be picked only where it is "custom". */
  baskets: { target: string; name: string; size: number; weighting: SignalWeighting["scheme"] }[];
};

export const isScope = (v: unknown): v is Scope => v === "stock" || v === "basket";

/**
 * An industry basket signals can run on: two stocks or more, and not a broad index. The Nifty 500,
 * Midcap 150 and Smallcap 250 (150 to 500 stocks) are left out: a cold backtest of that many can't
 * finish inside the route's time, and the alerts cron shares one deadline. Every industry (the
 * largest, banks, has about 100) and the Nifty 50 stay. (A size cap at a saved basket's 75 would
 * have dropped banks, real estate, autos and consumer brands.)
 */
export const signalIndustry = (b: Pick<IndustryBasket, "slug" | "stocks">): boolean => b.stocks.length > 1 && !isBroadIndex(b.slug);

/** As the basket's page reads it (lib/baskets/store.ts toSaved): custom wins, then market cap. */
const savedScheme = (row: { weighting: string; customWeighting: boolean }): SignalWeighting["scheme"] => (row.customWeighting ? "custom" : row.weighting === "MCAP" ? "mcap" : "equal");

/** The stock or basket a request names, or null when it doesn't exist or isn't the user's. */
export async function resolveTarget(scope: Scope, target: string, userId: string): Promise<Target | null> {
  if (scope === "stock") {
    const s = basketStock(target.toUpperCase());
    return s ? { scope, target: s.ticker, name: s.name, tickers: [s.ticker], weighting: EQUAL } : null;
  }
  if (target.startsWith("industry:")) {
    const b = getIndustryBasket(target.slice("industry:".length));
    return b && b.stocks.length && !isBroadIndex(b.slug) ? { scope, target, name: b.name, tickers: b.stocks.map((s) => s.ticker), weighting: EQUAL } : null;
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(target)) return null;
  const row = await prisma.basket.findFirst({ where: { id: target, userId }, select: { name: true, weighting: true, customWeighting: true, items: { select: { ticker: true, weight: true } } } });
  const tickers = row?.items.map((i) => i.ticker).filter((t) => basketStock(t)) ?? [];
  if (!row || !tickers.length) return null;
  const scheme = savedScheme(row);
  const weighting: SignalWeighting = scheme === "custom" ? { scheme, weights: Object.fromEntries(row.items.filter((i) => i.weight != null).map((i) => [i.ticker, i.weight!])) } : scheme === "mcap" ? { scheme } : EQUAL;
  return { scope, target, name: row.name, tickers, weighting };
}

/** Everything the picker offers this user: covered stocks, industry baskets, and their own baskets. */
export async function listTargets(userId: string): Promise<TargetChoices> {
  const own = await prisma.basket
    .findMany({ where: { userId }, orderBy: { updatedAt: "desc" }, select: { id: true, name: true, weighting: true, customWeighting: true, items: { select: { ticker: true } } } })
    .catch((e) => (console.error("signals: own baskets read failed", e), []));
  return {
    stocks: listBasketUniverse()
      .map((s) => ({ ticker: s.ticker, name: s.name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    industries: listIndustryBaskets()
      .filter(signalIndustry)
      .map((b) => ({ target: `industry:${b.slug}`, name: b.name, size: b.stocks.length }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    baskets: own.map((b) => ({ target: b.id, name: b.name, size: b.items.length, weighting: savedScheme(b) })).filter((b) => b.size > 0),
  };
}
