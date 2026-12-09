import { NextResponse } from "next/server";
import { findSupplierByTicker } from "@/lib/sector-content";
import { isChartRange } from "@/lib/live/yahoo";
import { popupOhlc, StoreUnreadable } from "@/lib/prices/store";
import { ensureFinancials } from "@/lib/financials/load";

// GET /api/stock/VOLTAS/ohlc?range=1M|6M|1Y|2Y|3Y|5Y|MAX
// Candles + volume (and the same closes /chart serves): the price store for every range it keeps
// (1M to 5Y), Yahoo only for "All" (prices/store.ts popupOhlc). A series stored as closes only
// (Screener's) has no candles: the 502 here means "use /chart for a plain line". The store couldn't
// be read just now: 503 kept nowhere, and the pop-up's /chart fallback or a retry reads it afresh.
export async function GET(req: Request, { params }: { params: Promise<{ ticker: string }> }) {
  await ensureFinancials();
  const { ticker } = await params;
  const range = new URL(req.url).searchParams.get("range");
  if (!findSupplierByTicker(ticker)) return NextResponse.json({ error: "unknown ticker" }, { status: 404 });
  if (!isChartRange(range)) return NextResponse.json({ error: "bad range" }, { status: 400 });

  let data;
  try {
    data = await popupOhlc(ticker, range);
  } catch (e) {
    if (!(e instanceof StoreUnreadable)) throw e;
    return NextResponse.json({ error: "prices loading" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (!data) return NextResponse.json({ error: "unavailable" }, { status: 502 });
  return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } });
}
