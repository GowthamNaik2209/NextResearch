// Every 15 minutes (vercel.json): expires the cached pages whose figures or IPO facts have changed in
// the database since the site last read them (src/lib/data-check.ts). Usually finds nothing and costs
// two small reads. Same guard as the other crons (CRON_SECRET); crons run on production only, and the
// other environments re-read every 15 minutes instead (financials/load.ts). 503 when either side
// couldn't be compared, so the cron log shows it.
import { revalidateTag } from "next/cache";
import { cachedByName } from "@/lib/backstop";
import { cronAuthorized } from "@/lib/cron-auth";
import { checkData } from "@/lib/data-check";
import { shownTableMarker } from "@/lib/financials/load";
import { readTableMarker } from "@/lib/financials/marker";
import { shownIpoRows, storedIpoRows } from "@/lib/ipo-content/live-load";
import { cronJson } from "@/lib/ops/cron-status";
import { prisma } from "@/lib/prisma";

export const maxDuration = 60;

// Kept for good the first time each release asks: only that time does the function run.
const RELEASE = process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_URL ?? "local";
async function firstRun(): Promise<boolean> {
  let ran = false;
  await cachedByName(async (release: string) => (ran = true, release), "data-check-release-v1", { revalidate: false })(RELEASE);
  return ran;
}

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const r = await checkData({
    figures: { shown: shownTableMarker, stored: () => readTableMarker(prisma) },
    ipos: { shown: shownIpoRows, stored: storedIpoRows },
    firstRun,
    expire: (tag) => revalidateTag(tag, { expire: 0 }),
  });
  return cronJson(r, r.figures === "unread" || r.ipos === "unread");
}
