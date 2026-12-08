import type { BasketStock } from "@/lib/baskets/industry";

/**
 * What the stock picker lists for each covered company: enough to name it, file it under its
 * industries and layers, and mark a one-off. The full basket record (figures, projection) is
 * fetched when the stock is added (fetchBasketRecords), so the editor's page doesn't carry the
 * whole covered universe with its projections (and re-send it on every refresh).
 */
export type PickerStock = Pick<BasketStock, "ticker" | "name" | "layer" | "oneOff"> & {
  /** Its layer by industry slug, only where it differs from `layer`. */
  layerIn: Record<string, string>;
  /** The industries it is mapped in (slugs), primary first. */
  industries: string[];
};

export function toPickerStock(s: BasketStock): PickerStock {
  // Its layer in each industry, where that differs from its home layer (the picker falls back to it).
  const layerIn = Object.fromEntries(Object.entries(s.layerIn).filter(([, l]) => l !== s.layer));
  const out: PickerStock = { ticker: s.ticker, name: s.name, layer: s.layer, layerIn, industries: s.industries.map((i) => i.slug) };
  if (s.oneOff) out.oneOff = s.oneOff;
  return out;
}

// Tickers per request: keeps a URL short when "Add all" adds a whole index.
const PER_REQUEST = 100;

/** The full basket records for these tickers (/api/stock/records), or null when any request failed. */
export async function fetchBasketRecords(tickers: string[]): Promise<BasketStock[] | null> {
  const parts: string[][] = [];
  for (let i = 0; i < tickers.length; i += PER_REQUEST) parts.push(tickers.slice(i, i + PER_REQUEST));
  try {
    const got = await Promise.all(
      parts.map(async (part) => {
        const res = await fetch(`/api/stock/records?t=${part.map(encodeURIComponent).join(",")}`);
        if (!res.ok) throw new Error(String(res.status));
        return ((await res.json()) as { stocks: BasketStock[] }).stocks;
      }),
    );
    return got.flat();
  } catch {
    return null;
  }
}
