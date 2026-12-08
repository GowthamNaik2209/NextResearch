import { NextResponse } from "next/server";
import { getMarketStocks } from "@/lib/landing/market-data";

// A day's first build reads every covered stock's prices; the request answers within getMarketStocks'
// wait either way and the build carries on after it.
export const maxDuration = 60;

// GET /api/landing/stocks - the landing page's movers and watchlist figures for the latest trading
// day. The page is rebuilt from a cache every 15 minutes, so one rebuilt while these were still being
// worked out asks here (MarketPulse) instead of reading "updating" until its next rebuild. 503 while
// they are being worked out (never cached); once built, the CDN keeps them 5 minutes.
export async function GET() {
  const stocks = await getMarketStocks();
  if (!stocks) return NextResponse.json({ error: "updating" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(stocks, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } });
}
