// The companies behind a mix's picks (./mix.ts), and the lists the "+ Add" picker offers. Server only:
// baskets and the watchlist are read from the database, a basket only for its owner (or when it is
// shared), a watchlist only as the signed-in reader's own. Needs ensureFinancials() first.
import { prisma } from "@/lib/prisma";
import { basketStock, getIndustryBasket, isBroadIndex, listBasketUniverse, listIndustryBaskets } from "@/lib/baskets/industry";
import { getVisibleBasket } from "@/lib/baskets/store";
import { memoByFinancials } from "@/lib/financials/store";
import { proTableGroups, tableTickers } from "@/lib/protables/finder";
import { signalIndustry } from "@/lib/signals/industry";
import { getSector } from "@/lib/sector-content";
import { WATCHLIST, type MixTool } from "./mix";
import type { CoveredPicks, PickGroup } from "./search";

/** One pick as found. problem: nothing of it could be used, and why (broad: an index the tester doesn't run). dropped: its stocks that are no longer covered, left out. */
export type ResolvedPick = { id: string; name: string; tickers: string[]; dropped: string[]; problem?: "gone" | "signin" | "empty" | "broad" };

const watchlistOf = async (userId: string) =>
  (await prisma.watchlist.findMany({ where: { userId }, select: { company: { select: { ticker: true } } }, orderBy: { addedAt: "desc" } })).map((r) => r.company.ticker);

/** An industry's companies as each tool counts them: every listed one in its Pro table, its basket's in the tester. */
function industryPick(slug: string, tool: MixTool): { name: string; tickers: string[] } | null {
  if (tool === "test") {
    const b = getIndustryBasket(slug);
    return b && b.stocks.length && !isBroadIndex(slug) ? { name: b.name, tickers: b.stocks.map((s) => s.ticker) } : null;
  }
  const sector = getSector(slug);
  const tickers = tableTickers(slug);
  return sector && !sector.muted && tickers.length ? { name: sector.name, tickers } : null;
}

async function resolvePick(id: string, tool: MixTool, userId: string | null): Promise<ResolvedPick> {
  const gone = (name: string): ResolvedPick => ({ id, name, tickers: [], dropped: [], problem: "gone" });
  const own = (name: string, all: string[]): ResolvedPick => {
    const tickers = all.filter((t) => basketStock(t));
    return { id, name, tickers, dropped: all.filter((t) => !basketStock(t)), ...(tickers.length ? {} : { problem: "empty" as const }) };
  };
  if (id === WATCHLIST) return userId ? own("Your watchlist", await watchlistOf(userId)) : { ...gone("Your watchlist"), problem: "signin" };
  const ref = id.slice(id.indexOf(":") + 1);
  if (id.startsWith("stock:")) {
    const s = basketStock(ref);
    return s ? { id, name: s.name, tickers: [s.ticker], dropped: [] } : gone(ref);
  }
  if (id.startsWith("industry:")) {
    const x = industryPick(ref, tool);
    if (x) return { id, ...x, dropped: [] };
    const sector = getSector(ref);
    return tool === "test" && sector && isBroadIndex(ref) ? { ...gone(sector.name), problem: "broad" } : gone(sector?.name ?? ref);
  }
  const b = await getVisibleBasket(ref, userId);
  if (b) return own(b.name, b.items.map((i) => i.ticker));
  return userId ? gone("A basket") : { ...gone("A basket"), problem: "signin" };
}

/** Every pick, in order, and the companies they hold together (each once, in the order first met). */
export async function resolveMix(picks: string[], tool: MixTool, userId: string | null): Promise<{ picks: ResolvedPick[]; tickers: string[] }> {
  const got = await Promise.all(picks.map((p) => resolvePick(p, tool, userId)));
  return { picks: got, tickers: [...new Set(got.flatMap((p) => p.tickers))] };
}

/** What the "+ Add" list offers everyone. */
const covered = memoByFinancials((): Record<MixTool, CoveredPicks> => {
  const stocks = listBasketUniverse()
    .map((s): [string, string] => [s.ticker, s.name])
    .sort((a, b) => a[1].localeCompare(b[1]));
  const baskets = new Map(listIndustryBaskets().filter(signalIndustry).map((b) => [b.slug, b.stocks.map((s) => s.ticker)]));
  const groups = (tickersOf: (slug: string) => string[]): PickGroup[] =>
    proTableGroups()
      .map((g) => ({
        label: g.label,
        items: g.items.map((i) => ({ id: `industry:${i.slug}`, name: i.name, ...(i.also ? { also: i.also } : {}), tickers: tickersOf(i.slug) })).filter((i) => i.tickers.length > 0),
      }))
      .filter((g) => g.items.length > 0);
  return { pro: { groups: groups(tableTickers), stocks }, test: { groups: groups((s) => baskets.get(s) ?? []), stocks } };
});
export const coveredPicks = (tool: MixTool): CoveredPicks => covered()[tool];

/** What it offers the signed-in reader: their baskets, newest first, and their watchlist. Empty ones are left out. */
export async function myPicks(userId: string): Promise<PickGroup[]> {
  const [baskets, watchlist] = await Promise.all([
    prisma.basket.findMany({ where: { userId }, orderBy: { updatedAt: "desc" }, select: { id: true, name: true, items: { select: { ticker: true } } } }),
    watchlistOf(userId),
  ]);
  const listed = (ts: string[]) => ts.filter((t) => basketStock(t));
  return [
    { label: "Your baskets", items: baskets.map((b) => ({ id: `basket:${b.id}`, name: b.name, tickers: listed(b.items.map((i) => i.ticker)) })) },
    { label: "Your watchlist", items: [{ id: WATCHLIST, name: "Your watchlist", tickers: listed(watchlist) }] },
  ]
    .map((g) => ({ ...g, items: g.items.filter((i) => i.tickers.length > 0) }))
    .filter((g) => g.items.length > 0);
}

