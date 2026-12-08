// Sets an IPO deck's moving facts in the database (table IpoLive), the daily IPO check's only write:
//   npx tsx scripts/ipo-live-set.ts <slug> <update.json>           dry run: shows the result, writes nothing
//   npx tsx scripts/ipo-live-set.ts <slug> <update.json> --write   writes it
// The update is an IpoLivePatch (src/lib/ipo-content/live-store.ts) holding only what changed; it is
// combined with the stored row (issue terms and live keys replace, dates merge, sources add up).
// The write is refused if the resulting deck would be malformed (a structural problem from
// validate.ts: bad dates, dates out of order, sizes that do not add up). Lines of written analysis the
// new facts contradict are listed as "rerun needed"; they do not block the write. The site picks the
// change up within about half an hour (src/lib/ipo-content/live-load.ts). Runbook: docs/IPO-DAILY-UPDATE.md.
import { readFileSync } from "node:fs";
import { authoredIpo, getIpo } from "../src/lib/ipo-content";
import { validateIpoParts } from "../src/lib/ipo-content/validate";
import { combinePatches, installIpoLive, LIVE_ISSUE_KEYS, type IpoLivePatch } from "../src/lib/ipo-content/live-store";
import { readIpoLiveRows, writeIpoLiveRow } from "../src/lib/ipo-content/live-db";
import { parseDay } from "../src/lib/ipo-content/status";
import { installFinancialsFromDatabase } from "../src/lib/financials/test-db";

const [slug, file, flag] = process.argv.slice(2);
const write = flag === "--write";

/** Type checks on the update itself, before it is combined: wrong types never reach the table. */
function shapeErrors(u: IpoLivePatch): string[] {
  const e: string[] = [];
  const isNum = (x: unknown) => x === null || (typeof x === "number" && Number.isFinite(x));
  const isStr = (x: unknown) => x === null || typeof x === "string";
  if (typeof u.checked !== "string" || parseDay(u.checked) == null) e.push('checked must be a day like "7 Dec 2026"');
  for (const k of Object.keys(u)) if (!["checked", "issue", "live", "sources"].includes(k)) e.push(`unknown key "${k}"`);
  for (const [k, v] of Object.entries(u.issue ?? {})) {
    if (!(LIVE_ISSUE_KEYS as readonly string[]).includes(k)) e.push(`issue.${k} is not a moving fact (allowed: ${LIVE_ISSUE_KEYS.join(", ")})`);
    else if (/Cr$|Price$/.test(k) ? !isNum(v) : !isStr(v)) e.push(`issue.${k} has the wrong type`);
  }
  const l = u.live ?? {};
  for (const k of Object.keys(l)) if (!["dates", "anchor", "subscription", "listing", "note"].includes(k)) e.push(`unknown key live.${k}`);
  for (const [k, v] of Object.entries(l.dates ?? {})) {
    if (!["anchor", "open", "close", "allotment", "listing"].includes(k)) e.push(`unknown date live.dates.${k}`);
    else if (typeof v !== "string" || parseDay(v) == null) e.push(`live.dates.${k} must be a day like "11 Dec 2026"`);
  }
  if (l.anchor && (!isNum(l.anchor.amountCr) || !isNum(l.anchor.investors ?? null))) e.push("live.anchor: amountCr and investors are numbers");
  const s = l.subscription;
  if (s) {
    if (typeof s.asOf !== "string" || typeof s.final !== "boolean" || typeof s.overall !== "number") e.push("live.subscription needs asOf (text), final (true/false) and overall (number)");
    for (const k of ["qib", "nii", "retail", "employee"] as const) if (!isNum(s[k] ?? null)) e.push(`live.subscription.${k} must be a number`);
  }
  if (l.listing && (!isNum(l.listing.nse ?? null) || !isNum(l.listing.bse ?? null))) e.push("live.listing: nse and bse are numbers (₹ per share)");
  if (l.note != null && typeof l.note !== "string") e.push("live.note is one sentence of text");
  for (const src of u.sources ?? []) if (!src.title || !src.source || !/^https:\/\//.test(src.url)) e.push(`source needs title, source and an https url: ${JSON.stringify(src)}`);
  return e;
}

async function main() {
  if (!slug || !file) throw new Error("usage: npx tsx scripts/ipo-live-set.ts <slug> <update.json> [--write]");
  if (!authoredIpo(slug)) throw new Error(`no IPO deck "${slug}" (src/lib/ipo-content/${slug}.ts)`);
  const update = JSON.parse(readFileSync(file, "utf8")) as IpoLivePatch;
  const bad = shapeErrors(update);
  if (bad.length) throw new Error(`update refused:\n  - ${bad.join("\n  - ")}`);

  await installFinancialsFromDatabase();
  const rows = await readIpoLiveRows();
  const next = combinePatches(rows[slug] ?? null, update);
  installIpoLive({ ...rows, [slug]: next });

  const deck = getIpo(slug)!;
  const { structural, prose } = validateIpoParts(deck);
  console.log(`${deck.name}: ${deck.status.label}\n  ${deck.status.detail}\n`);
  for (const t of deck.timeline) console.log(`  ${t.done ? "✓" : " "} ${t.date}: ${t.event}`);
  if (structural.length) throw new Error(`refused - the deck would be malformed:\n  - ${structural.join("\n  - ")}`);
  if (prose.length) console.log(`\nRerun needed - written lines these facts contradict:\n  - ${prose.join("\n  - ")}`);

  if (!write) return console.log("\nDry run: nothing written. Add --write to store it.");
  await writeIpoLiveRow(slug, next);
  console.log(`\nWritten: IpoLive "${slug}" (the site shows it within about half an hour).`);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  },
);
