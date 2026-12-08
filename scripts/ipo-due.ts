// What the daily IPO check must look at today: `npx tsx scripts/ipo-due.ts [YYYY-MM-DD]`.
// Prints one markdown block per deck that needs news checked, saying which facts are due (anchor book,
// subscription, final figure, listing prices, a band for an approved issue), plus the items only the
// owner can decide (company-table tickers, retiring old listings). Reads the decks with the database's
// moving facts (table IpoLive), as the site shows them. Read-only: it changes nothing.
// The runbook is docs/IPO-DAILY-UPDATE.md.
import { getIpo, listIpos, unexpandedIpo } from "../src/lib/ipo-content";
import { installIpoLiveFromDatabase } from "../src/lib/ipo-content/live-db";
import { istToday, parseDay } from "../src/lib/ipo-content/status";

const arg = process.argv[2];
const today = arg ? Date.UTC(+arg.slice(0, 4), +arg.slice(5, 7) - 1, +arg.slice(8, 10)) : istToday();
const DAY = 86_400_000;
const RETIRE_AFTER_DAYS = 42;
const fmt = (t: number) =>
  new Date(t)
    .toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    })
    .replace("Sept", "Sep");

async function main() {
  await installIpoLiveFromDatabase();
  const out: string[] = [`# IPO decks due for a check - ${fmt(today)}`, ""];
  let count = 0;

  for (const r of listIpos(today)) {
    const raw = unexpandedIpo(r.slug)!;
    const live = raw.live;
    const due: string[] = [];
    const owner: string[] = [];
    const at = (s?: string) => (s ? parseDay(s) : null);
    const lists = live ? at(live.dates.listing) : at(r.timeline.find((t) => /^(listing|listed)\b/i.test(t.event))?.date ?? "");

    if (!live) {
      if (raw.status.stage === "approved" || raw.status.stage === "filed")
        due.push(
          "Any RHP, price band or issue dates? If so, write one IpoLive update with the band, size, lot, valuation and all the dates (scripts/ipo-live-set.ts, runbook step 3; never edit the deck's code); otherwise any change to the reported plan (size, timing, valuation)?",
        );
    } else {
      const d = live.dates;
      const sub = live.subscription;
      const reached = (s?: string) => {
        const t = at(s);
        return t != null && t <= today;
      };
      const past = (s?: string) => {
        const t = at(s);
        return t != null && t < today;
      };
      if (reached(d.anchor) && !reached(d.listing) && live.anchor?.amountCr == null) due.push("Anchor book: amount raised and number of anchor investors.");
      if (reached(d.open) && !past(d.close))
        due.push(
          `Subscription so far (overall, QIB, NII, retail${/employee/i.test(raw.issue.reservation ?? "") && !/no employee/i.test(raw.issue.reservation ?? "") ? ", employees" : ""}) with the time of the figure.`,
        );
      if (past(d.close) && !sub?.final) due.push("Final subscription after the close (exchange figure), and set `final: true`.");
      if (reached(d.listing) && !live.listing) due.push("Listing-day opening prices on NSE and BSE.");
      if (past(d.close) && raw.issue.issuePrice == null) due.push("Final issue price (usually the top of the band) once allotment is done -> issue.issuePrice.");
      if (!reached(d.open)) due.push("Any change to dates, band, size or anchor date before the issue opens?");
      if (reached(d.listing) && raw.status.stage !== "listed")
        owner.push(
          'Listed: add the company to the company table (`scripts/refresh-financials.ts --add=TICKER`, a database write) so the deck can show its live price; then set stage "listed" and `ticker`.',
        );
      const checked = at(live.checked);
      if (checked != null && checked < today - 7 * DAY && !reached(d.listing)) due.push(`Last checked ${live.checked}: re-read every live fact.`);
    }
    if (lists != null && lists < today - RETIRE_AFTER_DAYS * DAY && (raw.status.stage === "listed" || r.status.stage === "listed"))
      owner.push(`Listed ${fmt(lists)}, over ${RETIRE_AFTER_DAYS} days ago: retire the deck?`);

    if (!due.length && !owner.length) continue;
    count++;
    out.push(`## ${r.name} (${r.slug}) - ${getIpo(r.slug, today)!.status.label}`);
    for (const x of due) out.push(`- [ ] ${x}`);
    for (const x of owner) out.push(`- [owner] ${x}`);
    out.push("");
  }

  out.push("## New issues (report only, never draft a deck)");
  out.push("- [ ] Mainboard IPOs with an RHP, price band or SEBI approval in the last day that have no deck: list them for the owner to pick.");
  console.log(count ? out.join("\n") : [...out.slice(0, 2), "No deck has anything due today.", "", ...out.slice(-2)].join("\n"));
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
