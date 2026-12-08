import { NextResponse } from "next/server";
import { basketStock, type BasketStock } from "@/lib/baskets/industry";
import { ensureFinancials } from "@/lib/financials/load";
import { ensureRiskStats, riskStatsLoading } from "@/lib/baskets/projection-risk-data";

// Most tickers one request may ask for (the basket editor sends 100 at a time).
const MAX_TICKERS = 200;

// GET /api/stock/records?t=BEL,HAL — the basket records (figures, layers, 1- and 2-year
// projection) of these covered companies, for the basket editor: its picker lists only names and
// layers, and fetches a stock's full record when it is added. Unknown tickers are left out. While
// this instance still loads the price statistics (`statsLoading`), the projections use stand-ins,
// so the answer is cached only briefly, as /api/stock/[ticker]/projection does.
export async function GET(req: Request) {
  const tickers = [...new Set((new URL(req.url).searchParams.get("t") ?? "").split(",").map((t) => t.trim()).filter(Boolean))];
  if (!tickers.length || tickers.length > MAX_TICKERS) return NextResponse.json({ error: `1 to ${MAX_TICKERS} tickers` }, { status: 400 });
  await ensureFinancials();
  await ensureRiskStats();
  const stocks = tickers.map((t) => basketStock(t)).filter((s): s is BasketStock => s !== null);
  const statsLoading = riskStatsLoading();
  return NextResponse.json(
    { stocks, statsLoading },
    { headers: { "Cache-Control": statsLoading ? "public, s-maxage=15" : "public, s-maxage=900, stale-while-revalidate=900" } },
  );
}
