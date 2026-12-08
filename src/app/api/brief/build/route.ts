// The morning brief's market part (src/lib/brief/run.ts buildAndStore): Vercel Cron calls this at
// 7:30 am IST on weekdays (vercel.json), half an hour before the send.
//
// Same guard as the other crons (CRON_SECRET; refused without it, so local dev never runs it).
// It waits (up to 30 s) while a price top-up chunk is still running, then builds either way. No close,
// a close older than the latest due trading day (the Nifty 50 missed its bar, so the brief would find
// that close already sent and nobody gets one) or unfinished prices answer 503 with the same JSON
// (src/lib/ops/cron-status.ts).
//
// BRIEF_AUTO_SEND=0 turns the brief off. Crons run on production deployments only.
import { cronAuthorized } from "@/lib/cron-auth";
import { withoutVisitRefresh } from "@/lib/financials/auto";
import { buildAndStore } from "@/lib/brief/run";
import { prisma } from "@/lib/prisma";
import { waitForPrices } from "@/lib/prices/run-status";
import { briefBuildDegraded, cronJson } from "@/lib/ops/cron-status";

export const maxDuration = 120;
const PRICES_WAIT_MS = 30_000;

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
    const prices = await waitForPrices(prisma, Date.now() + PRICES_WAIT_MS);
    const built = await buildAndStore();
    return cronJson({ ...built, prices }, briefBuildDegraded(built, prices.day, prices));
  } catch (e) {
    console.error("brief build (cron): failed", e);
    return Response.json({ error: "build failed" }, { status: 500 });
  }
}
