import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureFinancials } from "@/lib/financials/load";
import { ensureRiskStats } from "@/lib/baskets/projection-risk-data";
import { MIX_LIMIT, isPersonal, overLimit, parseMix } from "@/lib/mix/mix";
import { toMixPick } from "@/lib/mix/note";
import { resolveMix } from "@/lib/mix/resolve";
import { buildMixTable } from "@/lib/protables/mix";

// As an industry's own table: a cold one reads prices for every company in it.
export const maxDuration = 300;

// GET /api/pro-tables/mix?mix=industry:railways,stock:TATAPOWER,... — one Pro table over several picks
// (lib/mix/mix.ts): the table, and `picks`, what each pick is and holds. Too many companies together
// is a 422 that still names the picks, so one can be taken off. The reader's own baskets and watchlist
// are read as them, so a mix with one is never cached; the rest is cached as an industry's table is.
export async function GET(req: Request) {
  const mix = parseMix(new URL(req.url).searchParams.get("mix"));
  if (!mix.length) return NextResponse.json({ error: "Nothing picked" }, { status: 404 });
  const personal = isPersonal(mix);
  const headers = (kept: string) => ({ "Cache-Control": personal ? "private, no-store" : kept });
  await ensureFinancials();
  let got: Awaited<ReturnType<typeof resolveMix>>;
  try {
    got = await resolveMix(mix, "pro", personal ? ((await getCurrentUser())?.id ?? null) : null);
  } catch (e) {
    console.error("pro tables: a mix's own picks couldn't be read", e);
    return NextResponse.json({ error: "Your baskets or watchlist couldn't be read right now." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
  const picks = got.picks.map(toMixPick);
  if (overLimit(mix, got.tickers.length, "pro"))
    return NextResponse.json({ error: `These picks hold ${got.tickers.length} companies together. A table of several picks holds up to ${MIX_LIMIT.pro}, so take one off.`, picks }, { status: 422, headers: headers("public, s-maxage=900") });
  await ensureRiskStats();
  const data = await buildMixTable(got.picks, got.tickers);
  return NextResponse.json({ ...data, picks }, { headers: headers(data.partial ? "public, s-maxage=60" : "public, s-maxage=900, stale-while-revalidate=3600") });
}
