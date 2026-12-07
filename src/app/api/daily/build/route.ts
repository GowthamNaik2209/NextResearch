// The Daily edition build (src/lib/daily/build.ts): Vercel Cron calls this at 11:15 pm IST and again at
// 11:40 pm (the retry, which keeps any section the first build had), every day (vercel.json).
// Same guard as the other crons (CRON_SECRET). DAILY_ENABLED=0 turns the daily jobs off.
import { cronAuthorized } from "@/lib/cron-auth";
import { buildEdition } from "@/lib/daily/build";

export const maxDuration = 300;

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.DAILY_ENABLED === "0") return Response.json({ status: "disabled" });
  try {
    return Response.json(await buildEdition(new Date()));
  } catch (e) {
    console.error("daily build (cron): failed", e);
    return Response.json({ error: "build failed" }, { status: 500 });
  }
}
