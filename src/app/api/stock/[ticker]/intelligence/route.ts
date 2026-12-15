import { NextResponse } from "next/server";
import { ensureFinancials } from "@/lib/financials/load";
import { getIntelligence } from "@/lib/intelligence/load";

// The stock pop-up's Intelligence tab reads the price store and a 5Y price history, so a cold instance can take a while.
export const maxDuration = 60;

// GET /api/stock/MEESHO/intelligence — the stock pop-up's "NextResearch Intelligence" tab: what changed
// lately and who is moving money in one covered company (src/lib/intelligence). Stored data that changes
// once a day, so it is CDN-cached for 15 minutes; a part that failed is named in `failed`.
export async function GET(_req: Request, { params }: { params: Promise<{ ticker: string }> }) {
  await ensureFinancials();
  const { ticker } = await params;
  const data = await getIntelligence(ticker);
  if (!data) return NextResponse.json({ error: "unknown ticker" }, { status: 404 });
  // A response with a failed part is kept briefly, so the next open tries again soon.
  const maxAge = data.failed.length ? 60 : 900;
  return NextResponse.json(data, { headers: { "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge}` } });
}
