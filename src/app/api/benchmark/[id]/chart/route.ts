import { NextResponse } from "next/server";
import { getBenchmark } from "@/lib/sector-content/benchmarks";
import { isChartRange } from "@/lib/live/yahoo";
import { popupSymbolChart, StoreUnreadable } from "@/lib/prices/store";

// GET /api/benchmark/nifty50/chart?range=1M|6M|1Y|2Y|3Y|5Y|MAX[&store=1] - only the ids in benchmarks.ts.
// The price store for every range it keeps (1M to 5Y), so an index's line ends on the same last close
// as the baskets and stocks drawn beside it; Yahoo only for "All" (prices/store.ts popupSymbolChart).
// `store=1` (the "B:" keys) is still accepted and reads the same. The store couldn't be read just now:
// 503 kept nowhere, so a retry reads it afresh.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const range = new URL(req.url).searchParams.get("range");
  const b = getBenchmark(id);
  if (!b) return NextResponse.json({ error: "unknown benchmark" }, { status: 404 });
  if (!isChartRange(range)) return NextResponse.json({ error: "bad range" }, { status: 400 });

  let data;
  try {
    data = await popupSymbolChart(b.symbol, range);
  } catch (e) {
    if (!(e instanceof StoreUnreadable)) throw e;
    return NextResponse.json({ error: "prices loading" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (!data) return NextResponse.json({ error: "unavailable" }, { status: 502 });
  return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } });
}
