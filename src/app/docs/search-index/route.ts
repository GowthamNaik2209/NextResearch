import { NextResponse } from "next/server";
import { buildSearchIndex } from "@/lib/sector-content/stats";
import { ensureFinancials } from "@/lib/financials/load";

// GET /docs/search-index: the landing page's search box index (every theme, company and IPO, ~1,000
// entries), fetched when the box is first focused rather than built into the hero's HTML. The same
// for everyone: built ahead and rebuilt on the cached company table's clock (load.ts).
export const revalidate = 900;

export async function GET() {
  await ensureFinancials();
  return NextResponse.json(buildSearchIndex(), { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=900" } });
}
