import type { OutMail } from "@/lib/brief/mailer";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/site";
import type { OwnerRow } from "./store";

// The daily owner digest. Window (our call): comments created in the 24 hours before the run, so the
// 9 pm IST cron covers the day since its last run. Held ones are listed whatever their age, until reviewed.
const DAY_MS = 24 * 60 * 60 * 1000;
const EXCERPT = 200;

export const digestSince = (now: Date): Date => new Date(now.getTime() - DAY_MS);

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const excerpt = (s: string) => {
  const chars = Array.from(s.trim().replace(/\s+/g, " "));
  return chars.length > EXCERPT ? `${chars.slice(0, EXCERPT).join("")}...` : chars.join("");
};

export function digestMail(rows: { live: OwnerRow[]; held: OwnerRow[] }, to: string, now: Date): OutMail | null {
  const { live, held } = rows;
  if (!live.length && !held.length) return null;
  const moderation = `${SITE_URL}/blog/moderation`;
  const link = (r: OwnerRow, isHeld: boolean) => (isHeld ? moderation : `${SITE_URL}/blog/${r.postSlug}`);

  const day = now.toISOString().slice(0, 10);
  const textLines: string[] = [`Blog comments, ${day}`, ""];
  const htmlParts: string[] = [`<p style="font:14px/1.5 sans-serif;color:#666">Blog comments, ${day}</p>`];
  const section = (title: string, list: OwnerRow[], isHeld: boolean) => {
    if (!list.length) return;
    textLines.push(title, "");
    htmlParts.push(`<h2 style="font:600 15px/1.4 sans-serif;margin:20px 0 8px">${escapeHtml(title)}</h2>`);
    for (const r of list) {
      const url = link(r, isHeld);
      const body = excerpt(r.body);
      textLines.push(`${r.postTitle} - ${r.name}`, body, url, "");
      htmlParts.push(
        `<p style="font:14px/1.5 sans-serif;margin:0 0 14px"><strong>${escapeHtml(r.postTitle)}</strong> - ${escapeHtml(r.name)}<br>${escapeHtml(body)}<br><a href="${escapeHtml(url)}">${escapeHtml(url)}</a></p>`,
      );
    }
  };
  section(`Waiting for review (${held.length})`, held, true);
  section(`New comments, last 24 hours (${live.length})`, live, false);
  if (held.length) {
    textLines.push(`Approve or reject held comments: ${moderation}`);
    htmlParts.push(`<p style="font:14px/1.5 sans-serif"><a href="${moderation}">Open the moderation page</a></p>`);
  }
  return {
    to,
    subject: `Blog: ${held.length} held, ${live.length} new comments`,
    text: textLines.join("\n"),
    html: `<div>${htmlParts.join("")}</div>`,
    unsubscribe: `mailto:${CONTACT_EMAIL}`,
  };
}
