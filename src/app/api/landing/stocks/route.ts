import { NextResponse } from "next/server";
import { getMarketStocks } from "@/lib/landing/market-data";

// The figures come with the company table (its price figures), so the answer needs only that load.
export const maxDuration = 60;

// GET /api/landing/stocks - the landing page's movers and watchlist figures to the price figures'
// last close. The page is rebuilt from a cache every 15 minutes, so one rendered when the company
// table couldn't be read asks here (MarketPulse) instead of reading "updating" until its next
// rebuild. 503 while the table can't be read (never cached); otherwise the CDN keeps them 5 minutes.
export async function GET() {
  const stocks = await getMarketStocks();
  if (!stocks) return NextResponse.json({ error: "updating" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(stocks, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } });
}
