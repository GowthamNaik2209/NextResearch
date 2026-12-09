import { NextResponse } from "next/server";
import { findSupplierByTicker } from "@/lib/sector-content";
import { isChartRange } from "@/lib/live/yahoo";
import { popupChart, StoreUnreadable } from "@/lib/prices/store";
import { ensureFinancials } from "@/lib/financials/load";

// GET /api/stock/VOLTAS/chart?range=1M|6M|1Y|2Y|3Y|5Y|MAX[&store=1]
// The price store for every range it keeps (1M to 5Y), ending on the last close like every figure
// on the page; Yahoo only for "All", which the store doesn't keep (prices/store.ts popupChart). The
// pop-up lays the live price tag over it in the browser. `store=1` (the Backtest view's and the
// basket comparison charts' "S:" keys) is still accepted and reads the same.
// The store couldn't be read just now (a slow query, a pause): 503 kept nowhere, so a retry a moment
// later reads it afresh rather than a CDN holding the failure.
export async function GET(req: Request, { params }: { params: Promise<{ ticker: string }> }) {
  await ensureFinancials();
  const { ticker } = await params;
  const range = new URL(req.url).searchParams.get("range");
  if (!findSupplierByTicker(ticker)) return NextResponse.json({ error: "unknown ticker" }, { status: 404 });
  if (!isChartRange(range)) return NextResponse.json({ error: "bad range" }, { status: 400 });

  let data;
  try {
    data = await popupChart(ticker, range);
  } catch (e) {
    if (!(e instanceof StoreUnreadable)) throw e;
    return NextResponse.json({ error: "prices loading" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (!data) return NextResponse.json({ error: "unavailable" }, { status: 502 });
  return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } });
}
