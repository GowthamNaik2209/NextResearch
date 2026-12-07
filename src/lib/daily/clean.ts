// Clean-up helpers for filings and bulk/block deals.

const squash = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Drops repeats: same ticker + type + first 80 characters of the squashed summary. First one wins. */
export function dedupeFilings<T extends { ticker: string; type: string; summary: string }>(fs: T[]): T[] {
  const seen = new Set<string>();
  return fs.filter((f) => {
    const key = `${f.ticker}|${f.type}|${squash(f.summary).slice(0, 80)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

type Deal = { symbol: string; clientName: string; side: "BUY" | "SELL"; day: string };

/** True when the same client both bought and sold the same symbol on the same day. */
export function isRoundTrip(deals: Deal[], d: Deal): boolean {
  return deals.some((x) => x.symbol === d.symbol && x.clientName === d.clientName && x.day === d.day && x.side !== d.side);
}
