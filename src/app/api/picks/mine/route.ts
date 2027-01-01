import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureFinancials } from "@/lib/financials/load";
import { myPicks } from "@/lib/mix/resolve";

// GET /api/picks/mine — what the "+ Add" list offers the signed-in reader: their baskets and
// watchlist. Their own data: never cached.
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ signedIn: false, groups: [] }, { headers: NO_STORE });
    await ensureFinancials();
    return NextResponse.json({ signedIn: true, groups: await myPicks(user.id) }, { headers: NO_STORE });
  } catch (e) {
    console.error("picks: own baskets and watchlist read failed", e);
    return NextResponse.json({ error: "Your baskets and watchlist couldn't load right now." }, { status: 503, headers: NO_STORE });
  }
}
