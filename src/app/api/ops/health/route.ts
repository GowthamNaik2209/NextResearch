// The data health check (src/lib/ops/health.ts): Vercel Cron calls this at 09:00 and 21:30 IST on
// weekdays (vercel.json) to see whether each daily job (company figures, price store, basket figures,
// FII / DII flows, morning brief) has reached the latest trading day it should have by now. It answers
// one JSON verdict per check, 503 when any is stale (so the run shows as failed in Vercel's cron log),
// and with OPS_ALERT_EMAIL set and the brief's mailer ready it emails one plain summary to that address
// when something is stale. It only reads.
//
// Same guard as the other crons (CRON_SECRET; refused without it). Crons run on production deployments only.
import { cronAuthorized } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";
import { evaluateHealth, istStamp, loadHealthInputs, sendHealthAlert, skippedChecks } from "@/lib/ops/health";
import { cronJson } from "@/lib/ops/cron-status";

export const maxDuration = 60;
const BUDGET_MS = 50_000;

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const start = Date.now();
  try {
    const now = new Date();
    const checks = evaluateHealth(await loadHealthInputs(prisma, now), now, skippedChecks());
    const stale = checks.filter((c) => c.status === "stale").map((c) => c.name);
    const alert = stale.length
      ? await sendHealthAlert(checks, now, start + BUDGET_MS).catch((e: unknown) => {
          console.error("ops health (cron): alert email failed", e);
          return "failed" as const;
        })
      : null;
    if (stale.length) console.error(`ops health (cron): stale ${stale.join(", ")}`);
    return cronJson({ at: istStamp(now), ok: !stale.length, stale, checks, alert }, stale.length > 0);
  } catch (e) {
    console.error("ops health (cron): check failed", e);
    return Response.json({ error: "check failed" }, { status: 500 });
  }
}
