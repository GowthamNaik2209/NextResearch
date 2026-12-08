// The cron side of the automatic company-table refresh (src/lib/financials/auto.ts): Vercel Cron
// calls this each weekday evening every 10 minutes from 18:30 to 19:20 IST, then at 20:00, 21:00,
// 22:00 and 23:00 (vercel.json), so a run finishes and publishes the same evening even when nobody
// visits; page visits only speed it up. Each call runs one long chunk of the due run (the slots are
// 10 minutes apart, so a chunk has finished before the next claims the lease). Once the day is
// published a call costs one query ("up-to-date"); while another chunk runs, or Screener's back-off
// holds the lease, it is "busy".
//
// Screener refusing us or down ("blocked"), a run with too many misses ("failed") or one whose figures
// failed the pre-publish check ("held", src/lib/financials/sanity.ts) answers 503 with the same JSON
// (src/lib/ops/cron-status.ts); the last two need a manual run, and every later call that day says
// "failed". "progress" is normal (the next slot carries on).
//
// Vercel Cron sends `Authorization: Bearer $CRON_SECRET`; without CRON_SECRET set the route refuses
// everything, so local dev never writes. FINANCIALS_AUTO_REFRESH=0 turns it off along with the visit
// trigger. Crons run on production deployments only.
import { cronAuthorized } from "@/lib/cron-auth";
import { runFinancialsChunk } from "@/lib/financials/auto";
import { cronJson, financialsDegraded } from "@/lib/ops/cron-status";

// One chunk takes up to ~4 minutes of Screener fetches; leave room to save and publish.
export const maxDuration = 300;
const BUDGET_MS = 230_000;

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.FINANCIALS_AUTO_REFRESH === "0") return Response.json({ status: "disabled" });
  try {
    const result = await runFinancialsChunk(BUDGET_MS);
    return cronJson(result, financialsDegraded(result));
  } catch (e) {
    console.error("financials refresh (cron): chunk failed", e);
    return Response.json({ error: "refresh failed" }, { status: 500 });
  }
}
