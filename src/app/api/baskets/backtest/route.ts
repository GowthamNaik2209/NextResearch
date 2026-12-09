import { NextResponse } from "next/server";
import { StoreUnreadable } from "@/lib/prices/store";
import { getCurrentUser } from "@/lib/auth";
import { isChartRange } from "@/lib/live/yahoo";
import { basketStock, getIndustryBasket } from "@/lib/baskets/industry";
import { backtestBasket, pricesPending } from "@/lib/baskets/run";
import { parseStrategy, shortHash } from "@/lib/baskets/strategy";
import { cleanTickers, getVisibleBasket } from "@/lib/baskets/store";
import { ensureFinancials } from "@/lib/financials/load";
import { backtestCacheControl, type BacktestKind } from "@/lib/baskets/backtest-cache";

// A cold industry basket fetches up to ~57 price histories (8 at a time).
export const maxDuration = 60;

// GET /api/baskets/backtest?range=1Y&(sector=ev4w | id=<basket id> | tickers=A,B,C)
//   [&w=equal|mcap|custom][&cw=TCS:40,INFY:60][&rb=never|monthly|quarterly|drift][&band=5][&join=listing]
// Returns the basket's value (100 on day one) plus each holding's return and contribution, and
// the turnover and trades its rebalancing took. With no strategy parameters it is bought at equal
// weights (a saved basket: its own weighting) and held, as it always has been. Custom with no cw
// reads a saved basket's own weights (equal for any other basket); "capped" reads as market cap and "layer" as equal (both since removed).
// join=listing: a stock listed during the period joins on its first trading day instead of being
// left out (the Recent listings rule-based basket backtests each stock from its listing).
export async function GET(req: Request) {
  await ensureFinancials();
  const q = new URL(req.url).searchParams;
  const range = q.get("range");
  if (!isChartRange(range)) return NextResponse.json({ error: "bad range" }, { status: 400 });
  let strategy = parseStrategy(q);
  let tickers: string[] = [];
  // What the response may be cached as (backtestCacheControl): an industry basket or a list of
  // tickers is the same for everyone; a saved basket depends on who asks and on its current
  // public/private setting.
  let kind: BacktestKind = "open";

  const sector = q.get("sector");
  const id = q.get("id");
  if (sector) {
    const b = getIndustryBasket(sector);
    if (!b) return NextResponse.json({ error: "unknown industry" }, { status: 404 });
    tickers = b.stocks.map((s) => s.ticker);
  } else if (id) {
    const user = await getCurrentUser();
    const b = await getVisibleBasket(id, user?.id ?? null);
    if (!b) return NextResponse.json({ error: "not found" }, { status: 404 });
    // The stocks the page draws (those the content still lists), as savedBasketQuery hashes them.
    tickers = b.items.map((i) => i.ticker).filter((t) => basketStock(t));
    // `v` names the stocks the page expects. A different set means an edit hasn't been saved yet
    // (the page asked mid-save) or the page is out of date: answer 409, cached nowhere, rather than
    // backtest the old stocks under the new name, which the browser would then keep showing.
    const v = q.get("v");
    if (v && v !== shortHash([...tickers].sort().join(","))) {
      return NextResponse.json({ error: "stale", tickers }, { status: 409, headers: { "Cache-Control": "no-store" } });
    }
    if (!q.get("w")) strategy = parseStrategy(q, b.weighting);
    // Custom weights only for the stocks in it now (a removed stock's kept % never counts).
    if (strategy.weighting === "custom" && !strategy.weights && b.weights) strategy = { ...strategy, weights: Object.fromEntries(Object.entries(b.weights).filter(([t]) => tickers.includes(t))) };
    kind = b.isPublic ? "saved-public" : "saved-private";
  } else {
    tickers = cleanTickers((q.get("tickers") ?? "").split(","));
  }
  if (!tickers.length) return NextResponse.json({ error: "no stocks" }, { status: 400 });

  // The Nifty 50's closes unreadable (src/lib/prices/store.ts StoreUnreadable): a 503 no CDN keeps, so
  // the page's retry reads again rather than a cached failure.
  let data: Awaited<ReturnType<typeof backtestBasket>>;
  try {
    data = await backtestBasket(tickers, range, strategy, { joinLate: q.get("join") === "listing" });
  } catch (e) {
    if (e instanceof StoreUnreadable) return NextResponse.json({ error: "prices unavailable, try again" }, { status: 503, headers: { "Cache-Control": "no-store" } });
    throw e;
  }
  if (!data.points.length) return NextResponse.json({ error: "unavailable" }, { status: 502 });
  return NextResponse.json({ ...data, source: "basket" }, { headers: { "Cache-Control": backtestCacheControl(kind, pricesPending(data)) } });
}
