import { NextResponse } from "next/server";
import { getIdeasWithReturns, ideaStockInfo } from "@/lib/baskets/ideas-data";
import { withAwaitingFigures } from "@/lib/baskets/ideas";
import { screensAwaitingFigures } from "@/lib/baskets/kpi-screens";
import { basketStock } from "@/lib/baskets/industry";
import { ensureFinancials } from "@/lib/financials/load";

// The first build of the day's lists reads ~260 price histories (10 at a time), and each card's
// figure is its idea's own backtest. The answer goes out within ~40s (histories stop at 30s, cards
// wait 8s); the backtests still running carry on after it (getIdeasWithReturns' after()) and fill
// the shared cache. At 60s Vercel cut that tail off ("Task timed out after 60 seconds" on a 200),
// so the figures never finished and the next visits started them over; 300s lets them finish.
export const maxDuration = 300;

// GET /api/baskets/ideas - the day's basket ideas, each stock with its name for the cards. The
// lists and figures change once a day, so the CDN keeps them an hour (and serves a stale copy while
// it refreshes).
export async function GET() {
  await ensureFinancials();
  try {
    const { asOf, ideas: today, complete } = await getIdeasWithReturns();
    // Screens with no stocks only because their figures aren't added yet are listed too, saying so.
    const ideas = withAwaitingFigures(today, screensAwaitingFigures(ideaStockInfo()));
    return NextResponse.json(
      { asOf, ideas: ideas.map((i) => ({ ...i, stocks: i.stocks.map((s) => ({ ...s, name: basketStock(s.ticker)?.name ?? s.ticker })) })) },
      // Some cards still without a figure (the server is working them out): the CDN keeps it a minute only.
      { headers: { "Cache-Control": complete ? "public, s-maxage=3600, stale-while-revalidate=86400" : "public, s-maxage=60" } },
    );
  } catch (e) {
    console.error("[ideas] building the basket ideas failed", e);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
