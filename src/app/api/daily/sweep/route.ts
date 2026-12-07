// The evening news sweep (src/lib/daily/sweep.ts): Vercel Cron calls this four times a night
// (6, 8, 10 and 11:05 pm IST, vercel.json). Same guard as the other crons (CRON_SECRET).
// DAILY_ENABLED=0 turns the daily jobs off.
import { cronAuthorized } from "@/lib/cron-auth";
import { runSweep } from "@/lib/daily/sweep";

export const maxDuration = 300;

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.DAILY_ENABLED === "0") return Response.json({ status: "disabled" });
  try {
    return Response.json(await runSweep(270_000));
  } catch (e) {
    console.error("daily sweep (cron): failed", e);
    return Response.json({ error: "sweep failed" }, { status: 500 });
  }
}
