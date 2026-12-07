import { NextResponse } from "next/server";
import { getIndustryBasket } from "@/lib/baskets/industry";
import { ensureFinancials } from "@/lib/financials/load";
import { indexSeriesFor } from "@/lib/sector-content/benchmarks";
import { episodeMoves, parseWindows, scenarioWindows } from "@/lib/prices/episodes";

// GET /api/episodes?sector=nifty50&w=2008-01-10:2009-03-09,2013-05-22:2013-08-28
// Each listed stock's move (and the page's index: the Nifty 50, or its own for Nifty 500, Midcap 150, Smallcap 250) over each past window, from the price store: the
// explorer's "last time this happened" and its history ranking. Past prices don't change, so the CDN
// keeps an answer for a day.
// Only the page's own scenario episodes are answered (lib/sector-content/scenarios.ts): any other
// window, or more windows than the page has, is refused outright with a 400 (an answer missing
// some windows would leave the explorer waiting for them).
export async function GET(req: Request) {
  await ensureFinancials();
  const q = new URL(req.url).searchParams;
  const slug = q.get("sector") ?? "";
  const b = getIndustryBasket(slug);
  if (!b) return NextResponse.json({ error: "unknown industry" }, { status: 404 });
  const parsed = parseWindows(q.get("w") ?? "", scenarioWindows(slug));
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const episodes = await episodeMoves(
      b.stocks.map((s) => s.ticker),
      parsed.windows,
      indexSeriesFor(slug).symbol,
    );
    return NextResponse.json({ episodes }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch (e) {
    // The price store is slow or pausing after a slow read: the explorer asks again shortly.
    console.warn("[episodes]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
