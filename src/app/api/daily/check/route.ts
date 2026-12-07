// The missed-build alert (src/lib/daily/build.ts checkMissed): Vercel Cron calls this at 11:55 pm IST every
// day (vercel.json). With no edition for the day, the owner is emailed (DAILY_ALERT_TO); the previous
// edition stays up. Same guard as the other crons (CRON_SECRET). DAILY_ENABLED=0 turns it off.
import { cronAuthorized } from "@/lib/cron-auth";
import { checkMissed } from "@/lib/daily/build";

export const maxDuration = 300;

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.DAILY_ENABLED === "0") return Response.json({ status: "disabled" });
  try {
    return Response.json({ missed: await checkMissed(new Date()) });
  } catch (e) {
    console.error("daily check (cron): failed", e);
    return Response.json({ error: "check failed" }, { status: 500 });
  }
}
