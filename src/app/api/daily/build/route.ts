// The Daily edition build (src/lib/daily/build.ts): Vercel Cron calls this at 11:15 pm IST and again at
// 11:40 pm (the retry, which keeps any section the first build had), every day (vercel.json).
// Same guard as the other crons (CRON_SECRET). DAILY_ENABLED=0 turns the daily jobs off.
import { cronAuthorized } from "@/lib/cron-auth";
import { buildEdition } from "@/lib/daily/build";
import { parsePublishHook } from "@/lib/daily/publish-hook";

export const maxDuration = 300;

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (process.env.DAILY_ENABLED === "0") return Response.json({ status: "disabled" });
  const now = new Date();
  // Staging test hook: ?publishInMinutes=<1..120> sets the publish instant and skips the build window; only on preview or development (VERCEL_ENV).
  const hook = parsePublishHook(new URL(request.url).searchParams, process.env.VERCEL_ENV, now);
  if (!hook.ok) return Response.json({ error: hook.error }, { status: 400 });
  try {
    return Response.json(await buildEdition(now, hook.publishAt ? { publishAt: hook.publishAt } : {}));
  } catch (e) {
    console.error("daily build (cron): failed", e);
    return Response.json({ error: "build failed" }, { status: 500 });
  }
}
