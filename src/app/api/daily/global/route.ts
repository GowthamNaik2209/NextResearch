// The hourly re-read of the Daily's global strip (src/lib/daily/global-refresh.ts): Vercel Cron calls this at
// 22 past every hour, every day (vercel.json; a minute no other job starts on). Past the hour, so the run after the US close (4:00 pm in New York)
// already has it. Same guard as the other crons (CRON_SECRET). DAILY_ENABLED=0 turns the daily jobs off.
import { revalidateTag } from "next/cache";
import { cronAuthorized } from "@/lib/cron-auth";
import { refreshGlobal } from "@/lib/daily/global-refresh";
import { EDITION_TAG } from "@/lib/daily/read";

export const maxDuration = 60;

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.DAILY_ENABLED === "0") return Response.json({ status: "disabled" });
  try {
    const r = await refreshGlobal(new Date());
    // The pages read a published edition through a day-long cache; a new strip has to clear it.
    if (r.status === "updated") revalidateTag(EDITION_TAG, { expire: 0 });
    return Response.json(r);
  } catch (e) {
    console.error("daily global (cron): failed", e);
    return Response.json({ error: "refresh failed" }, { status: 500 });
  }
}
