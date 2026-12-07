// The Cache-Control header for /api/baskets/backtest.
//
// - "open": an industry basket or a list of tickers, the same answer for everyone, so the CDN
//   keeps it (5 min, served stale up to 15 min more while it refreshes).
// - "saved-public": a saved basket that is public right now. Its owner can make it private at any
//   moment, and a CDN copy would keep serving it to anyone with the link until it expired, so it is
//   only cached in the viewer's own browser for a minute.
// - "saved-private": a private basket, owner only: never stored anywhere.
// While a stock's prices are still loading (Yahoo slow) shared answers are held only briefly, so a
// reload soon fills them in.
export type BacktestKind = "open" | "saved-public" | "saved-private";

export function backtestCacheControl(kind: BacktestKind, pricesPending: boolean): string {
  if (kind === "saved-private") return "private, no-store";
  if (kind === "saved-public") return pricesPending ? "private, max-age=10" : "private, max-age=60";
  return pricesPending ? "public, s-maxage=30" : "public, s-maxage=300, stale-while-revalidate=900";
}
