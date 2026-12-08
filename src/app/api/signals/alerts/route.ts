// The nightly signal check and alert emails (src/lib/signals/alerts.ts): Vercel Cron calls this at
// 8:30 pm IST on weekdays, after the price store's evening top-up (vercel.json). Without
// SIGNAL_ALERTS_SEND=1 (and the mailer's keys) the events are logged but no email is sent: a dry run.
//
// It first waits (up to 45 s) while a price top-up chunk is still running, then checks either way;
// unfinished prices, many signals failing to load or unconfirmed emails answer 503 with the same
// JSON (src/lib/ops/cron-status.ts).
//
// Same guard as the other crons (CRON_SECRET). SIGNAL_ALERTS_CHECK=0 turns the check off.
import { cronAuthorized } from "@/lib/cron-auth";
import { withoutVisitRefresh } from "@/lib/financials/auto";
import { ensureFinancials } from "@/lib/financials/load";
import { checkSignals, sendAlerts } from "@/lib/signals/alerts";
import { prisma } from "@/lib/prisma";
import { waitForPrices } from "@/lib/prices/run-status";
import { cronJson, signalsDegraded } from "@/lib/ops/cron-status";

export const maxDuration = 300;
// The check stops starting signals after 200 s; the emails get until 290 s (maxDuration 300).
const CHECK_BUDGET_MS = 200_000;
const SEND_BUDGET_MS = 290_000;
// Longest wait for a running price top-up (out of the check's budget).
const PRICES_WAIT_MS = 45_000;

// The work runs with the financials visit trigger off (src/lib/financials/auto.ts withoutVisitRefresh):
// a chunk queued at the end of this call would be cut off by the time limit and its lease would hold
// up the visit-triggered ones.
export function GET(request: Request) {
  return withoutVisitRefresh(() => handle(request));
}

async function handle(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.SIGNAL_ALERTS_CHECK === "0") return Response.json({ status: "disabled" });
  try {
    const start = Date.now();
    const prices = await waitForPrices(prisma, start + PRICES_WAIT_MS);
    await ensureFinancials({ scheduleRefresh: false });
    const check = await checkSignals(start + CHECK_BUDGET_MS);
    const send = await sendAlerts(start + SEND_BUDGET_MS);
    console.log("signals alerts", JSON.stringify({ check, send, prices }));
    return cronJson({ check, send, prices }, signalsDegraded(prices, check, send));
  } catch (e) {
    console.error("signals alerts (cron): failed", e);
    return Response.json({ error: "check failed" }, { status: 500 });
  }
}
