// What a signal backtest runs on (docs/SIGNALS.md section 4): one covered stock, an industry's
// basket ("industry:<slug>", every listed stock mapped in it), one of the user's own baskets (its
// id) or a mix of several of these ("mix:<picks>", lib/mix), which is tested as one equal-weight
// basket of up to 75 stocks and isn't saved anywhere. Server only: an own basket is read from the database, and only by its owner. A basket comes
// with its saved weighting: an own basket's as stored, an industry basket's equal (its page's).
import { prisma } from "@/lib/prisma";
import { EQUAL, type SignalWeighting } from "./weighting";
import { basketStock, getIndustryBasket, isBroadIndex, listBasketUniverse, listIndustryBaskets } from "@/lib/baskets/industry";
import { MIX_LIMIT, isMixTarget, mixName, overLimit, picksOf } from "@/lib/mix/mix";
import { toMixPick, type MixPick } from "@/lib/mix/note";
import { resolveMix } from "@/lib/mix/resolve";
import { signalIndustry } from "./industry";

export type Scope = "stock" | "basket";
export type Target = { scope: Scope; target: string; name: string; tickers: string[]; weighting: SignalWeighting };

export type TargetChoices = {
  stocks: { ticker: string; name: string }[];
  industries: { target: string; name: string; size: number }[];
  /** `weighting`: the basket's saved one, the tester's default; Custom can be picked only where it is "custom". */
  baskets: { target: string; name: string; size: number; weighting: SignalWeighting["scheme"] }[];
};

export const isScope = (v: unknown): v is Scope => v === "stock" || v === "basket";

/** As the basket's page reads it (lib/baskets/store.ts toSaved): custom wins, then market cap. */
const savedScheme = (row: { weighting: string; customWeighting: boolean }): SignalWeighting["scheme"] => (row.customWeighting ? "custom" : row.weighting === "MCAP" ? "mcap" : "equal");

/** A mix as one basket, or why it can't be tested, with what each pick turned out to be. One that isn't there any more is left out. */
export async function resolveMixTarget(target: string, userId: string): Promise<(Target | { error: string }) & { picks: MixPick[] }> {
  const picks = picksOf({ scope: "basket", target });
  const got = await resolveMix(picks, "test", userId);
  const found = got.picks.map(toMixPick);
  if (!got.tickers.length) return { picks: found, error: "Nothing in this mix can be tested. Add a covered stock, an industry or one of your baskets." };
  if (overLimit(picks, got.tickers.length, "test")) return { picks: found, error: `This mix has ${got.tickers.length} stocks together. A test of several picks holds up to ${MIX_LIMIT.test}, so take one off.` };
  return { picks: found, scope: "basket", target, name: mixName(got.picks.filter((p) => !p.problem).map((p) => p.name)), tickers: got.tickers, weighting: EQUAL };
}

/** The stock or basket a request names, or null when it doesn't exist or isn't the user's. */
export async function resolveTarget(scope: Scope, target: string, userId: string): Promise<Target | null> {
  if (scope === "stock") {
    const s = basketStock(target.toUpperCase());
    return s ? { scope, target: s.ticker, name: s.name, tickers: [s.ticker], weighting: EQUAL } : null;
  }
  if (isMixTarget(target)) {
    const mix = await resolveMixTarget(target, userId);
    return "error" in mix ? null : mix;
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
