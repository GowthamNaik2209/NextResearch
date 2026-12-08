// Saved baskets: loading with access checks, and the shape the pages and API share.
import { cache } from "react";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getQuote } from "@/lib/live/yahoo";
import { basketStock, MAX_BASKET_STOCKS } from "./industry";
import type { Weighting } from "./run";
import { weightsValid } from "./strategy";

export type SavedBasket = {
  id: string;
  name: string;
  description: string | null;
  sourceSector: string | null;
  weighting: Weighting;
  isPublic: boolean;
  isOwner: boolean;
  createdAt: string;
  /** pickedFrom: the industry slug the stock was picked from (its layer label is read there), or null. */
  items: { ticker: string; priceAtAdd: number | null; addedAt: string; pickedFrom: string | null }[];
  /** Custom weights, % per stock: the ones in use, or kept from when the basket was last custom
   * (so switching to Equal and back doesn't lose them). Null when it never was. */
  weights: Record<string, number> | null;
};

type Row = NonNullable<Awaited<ReturnType<typeof loadRow>>>;

const loadRow = (id: string) => prisma.basket.findUnique({ where: { id }, include: { items: { orderBy: { addedAt: "asc" } } } });

export function toSaved(row: Row, userId: string | null): SavedBasket {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    sourceSector: row.sourceSector,
    weighting: row.customWeighting ? "custom" : row.weighting === "MCAP" ? "mcap" : "equal",
    isPublic: row.isPublic,
    isOwner: row.userId === userId,
    createdAt: row.createdAt.toISOString(),
    items: row.items.map((i) => ({ ticker: i.ticker, priceAtAdd: i.priceAtAdd ? i.priceAtAdd.toNumber() : null, addedAt: i.addedAt.toISOString(), pickedFrom: i.pickedFrom })),
    weights: row.items.some((i) => i.weight != null) ? Object.fromEntries(row.items.filter((i) => i.weight != null).map((i) => [i.ticker, i.weight!])) : null,
  };
}

/**
 * A basket the viewer may see: their own, or one its owner has shared. Null otherwise.
 * Wrapped in React's cache(): a basket page's metadata and body share one database read.
 * An id that can't be one of ours is "not found" without asking the database; a database error is
 * logged and thrown, so an outage shows as an error rather than as a basket that doesn't exist.
 */
export const getVisibleBasket = cache(async (id: string, userId: string | null): Promise<SavedBasket | null> => {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) return null;
  const row = await loadRow(id).catch((e) => {
    console.error(`basket ${id}: read failed`, e);
    throw e;
  });
  if (!row || (row.userId !== userId && !row.isPublic)) return null;
  return toSaved(row, userId);
});

/** Only tickers the content knows as listed, de-duplicated, capped at the basket limit. */
export function cleanTickers(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const out: string[] = [];
  for (const t of input) if (typeof t === "string" && !out.includes(t) && basketStock(t)) out.push(t);
  return out.slice(0, MAX_BASKET_STOCKS);
}

/**
 * Custom weights from a request, for exactly these tickers: every one a number from 0 to 100 and
 * together 100% (to a tenth). Null when they aren't, so a bad request never saves half a split.
 */
export function cleanWeights(input: unknown, tickers: string[]): Record<string, number> | null {
  if (!input || typeof input !== "object" || !tickers.length) return null;
  const src = input as Record<string, unknown>;
  const out: Record<string, number> = {};
  for (const t of tickers) {
    const v = src[t];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 100) return null;
    out[t] = Math.round(v * 100) / 100;
  }
  return weightsValid(out, tickers) ? out : null;
}

export const cleanName = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 60) : fallback);

/**
 * Record each new stock's live price, so the basket can show its move since it was added: the
 * quotes eight at a time, then every price in one UPDATE (addPricesUpdate), only where none is set yet.
 */
export async function fillAddPrices(basketId: string, tickers: string[]) {
  const prices: { ticker: string; price: number }[] = [];
  for (let i = 0; i < tickers.length; i += 8) {
    const got = await Promise.all(tickers.slice(i, i + 8).map(async (ticker) => ({ ticker, q: await getQuote(ticker).catch(() => null) })));
    for (const { ticker, q } of got) if (q && Number.isFinite(q.price)) prices.push({ ticker, price: q.price });
  }
  if (prices.length) await prisma.$executeRaw(addPricesUpdate(basketId, prices));
}

/**
 * One UPDATE for a basket's new prices (UPDATE ... FROM unnest). Prices go as text and are cast to
 * numeric, so the stored decimal is the number as written, as Prisma's own Decimal conversion stores it.
 */
export function addPricesUpdate(basketId: string, prices: { ticker: string; price: number }[]) {
  return Prisma.sql`
    UPDATE "BasketItem" AS i SET "priceAtAdd" = v.price
    FROM unnest(${prices.map((p) => p.ticker)}::text[], ${prices.map((p) => String(p.price))}::numeric[]) AS v(ticker, price)
    WHERE i."basketId" = ${basketId} AND i."ticker" = v.ticker AND i."priceAtAdd" IS NULL`;
}
