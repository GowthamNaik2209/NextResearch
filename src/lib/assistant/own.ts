// The signed-in reader's own watchlist and baskets, for questions about "my watchlist" or "my EV basket".
// The id comes from the session (api/assistant/ask), never from the browser's request or the model.
import { prisma } from "../prisma";
import { toSaved } from "../baskets/store";
import type { Own, OwnBasket, Saved } from "./types";

/** Reads each list the first time a lookup asks for it, and once per question; null when it can't be read. */
export function ownOf(userId: string): Own {
  const once = <T>(what: string, load: () => Promise<T>) => {
    let got: Promise<T | null> | null = null;
    return () =>
      (got ??= load().catch((e) => {
        console.error(`[ask] ${what} read failed`, e instanceof Error ? e.message : e);
        return null;
      }));
  };
  return {
    watchlist: once("watchlist", async (): Promise<Saved[]> => {
      const rows = await prisma.watchlist.findMany({ where: { userId }, select: { priceAtAdd: true, addedAt: true, company: { select: { ticker: true, name: true } } }, orderBy: { addedAt: "desc" } });
      return rows.map((r) => ({ ...r.company, priceAtAdd: r.priceAtAdd.toNumber() || null, addedAt: r.addedAt.toISOString() }));
    }),
    baskets: once("baskets", async (): Promise<OwnBasket[]> => {
      const rows = await prisma.basket.findMany({ where: { userId }, include: { items: { orderBy: { addedAt: "asc" } } }, orderBy: { createdAt: "desc" } });
      return rows.map((r) => toSaved(r, userId)).map(({ id, name, weighting, weights, items }) => ({ id, name, weighting, weights, items }));
    }),
  };
}
