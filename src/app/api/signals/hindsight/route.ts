import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureFinancials } from "@/lib/financials/load";
import { accessOf } from "@/lib/plan";
import { proNeeded } from "@/lib/plans";
import { StoreUnreadable } from "@/lib/prices/store";
import { PanelPending } from "@/lib/signals/data";
import { hindsightFor } from "@/lib/signals/hindsight-data";
import { resolveTarget } from "@/lib/signals/targets";

// POST /api/signals/hindsight { target } — signed-in only (docs/SIGNALS.md section 4d): the rules
// with the highest return on one covered stock over its last year, found by looking back, and how
// the year before's held up. The tester then runs them like any other rules (POST /api/signals).
const NO_STORE = { "Cache-Control": "private, no-store" };
// A new server instance builds the covered-stock comparison before it can search.
export const maxDuration = 300;

const fail = (status: number, error: string) => NextResponse.json({ error }, { status, headers: NO_STORE });

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail(401, "Sign in to use the strategy tester");
  if (!(await accessOf(user.id)).pro) return fail(403, proNeeded("The strategy tester is"));
  const body = (await req.json().catch(() => null)) as { target?: unknown } | null;
  await ensureFinancials();
  const target = typeof body?.target === "string" && body.target ? await resolveTarget("stock", body.target, user.id).catch(() => null) : null;
  if (!target) return fail(404, "Pick a covered stock");
  try {
    const got = await hindsightFor(target.tickers[0]);
    if (!got) return fail(503, "Prices for this stock couldn't load right now. Try again shortly.");
    if (!got.ok) return fail(422, got.error);
    return NextResponse.json(got.found, { headers: NO_STORE });
  } catch (e) {
    if (e instanceof PanelPending) return fail(503, "The search compares every covered stock, and that comparison is still loading. Try again in a minute.");
    if (e instanceof StoreUnreadable) return fail(503, "Prices couldn't load right now. Try again shortly.");
    console.error(`signals hindsight: ${target.target} failed`, e);
    return fail(500, "The search couldn't run right now. Try again shortly.");
  }
}
