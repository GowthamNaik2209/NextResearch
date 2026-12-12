// The daily blog digest: Vercel Cron calls this at 9 pm IST (vercel.json). Emails each owner address
// (OWNER_EMAILS) the held comments and the live ones from the last 24 hours; nothing to report, no mail.
import { cronAuthorized } from "@/lib/cron-auth";
import { deliverBatch, mailerReady } from "@/lib/brief/mailer";
import { digestMail, digestSince } from "@/lib/blog/digest";
import { digestRows } from "@/lib/blog/store";

export const maxDuration = 60;

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const owners = (process.env.OWNER_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (!mailerReady() || !owners.length) return Response.json({ status: "not configured" });
  try {
    const now = new Date();
    const rows = await digestRows(digestSince(now));
    const day = now.toISOString().slice(0, 10);
    let sent = 0;
    let failed = 0;
    for (const to of owners) {
      const mail = digestMail(rows, to, now);
      if (!mail) return Response.json({ status: "nothing to send" });
      const result = await deliverBatch([mail], { purpose: `blog-digest/${day}` });
      if (result === "sent") sent++;
      else if (result === "refused" || result === "unknown") failed++;
    }
    if (failed) {
      console.error("blog digest failed", { owners: owners.length, sent, failed });
      return Response.json({ status: "failed" }, { status: 502 });
    }
    return Response.json({ status: "sent", to: sent, held: rows.held.length, live: rows.live.length });
  } catch (e) {
    console.error("blog digest failed", e);
    return Response.json({ error: "digest failed" }, { status: 500 });
  }
}
