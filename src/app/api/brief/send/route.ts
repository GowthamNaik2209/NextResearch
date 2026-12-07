// Sends the stored morning brief (src/lib/brief/run.ts sendStored): Vercel Cron calls this at 8:00 am
// IST on weekdays, and again at 8:15 to retry anyone a refused batch left out (vercel.json). Without
// RESEND_API_KEY and BRIEF_FROM it only counts the recipients (a dry run).
//
// A send that left anyone out ("partly sent") answers 503 with the same JSON (src/lib/ops/cron-status.ts).
//
// Same guard as the other crons (CRON_SECRET). BRIEF_AUTO_SEND=0 turns the brief off.
import { cronAuthorized } from "@/lib/cron-auth";
import { withoutVisitRefresh } from "@/lib/financials/auto";
import { sendStored } from "@/lib/brief/run";
import { briefSendDegraded, cronJson } from "@/lib/ops/cron-status";

export const maxDuration = 300;
const BUDGET_MS = 270_000;

// The work runs with the financials visit trigger off (src/lib/financials/auto.ts withoutVisitRefresh):
// a chunk queued at the end of this call would be cut off by the time limit and its lease would hold
// up the visit-triggered ones.
export function GET(request: Request) {
  return withoutVisitRefresh(() => handle(request));
}

async function handle(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.BRIEF_AUTO_SEND === "0") return Response.json({ status: "disabled" });
  try {
    const sent = await sendStored(Date.now() + BUDGET_MS);
    return cronJson(sent, briefSendDegraded(sent));
  } catch (e) {
    console.error("brief send (cron): failed", e);
    return Response.json({ error: "send failed" }, { status: 500 });
  }
}
