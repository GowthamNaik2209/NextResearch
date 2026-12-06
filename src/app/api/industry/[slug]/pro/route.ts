import { NextResponse } from "next/server";
import { buildProTable } from "@/lib/protables/build";

// A cold industry reads prices for every stock; give it the full budget (like the projections page).
export const maxDuration = 300;

// GET /api/industry/transmission/pro — one industry's Pro tables (every covered company, every
// reading). A partial answer (stocks, risk stats, the industry comparison, the market returns or the
// shareholding still loading) is kept only a minute so the view asks again soon; a complete one is
// kept 15 minutes.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await buildProTable(slug);
  if (!data) return NextResponse.json({ error: "Unknown industry" }, { status: 404 });
  const cache = data.partial ? "public, s-maxage=60" : "public, s-maxage=900, stale-while-revalidate=3600";
  return NextResponse.json(data, { headers: { "Cache-Control": cache } });
}
