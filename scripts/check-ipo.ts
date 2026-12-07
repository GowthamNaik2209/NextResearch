// Prints the validation problems of one IPO deck (or all): `npx tsx scripts/check-ipo.ts [slug] [--live]`.
// Peers are checked against the company table, so it is read (read-only) from DATABASE_URL first.
// --live also lays the database's moving facts (table IpoLive) over the decks, as the site does, and
// lists written lines those facts contradict as "rerun needed" (they do not fail the check).
import { listIpos } from "../src/lib/ipo-content";
import { validateIpo, validateIpoParts } from "../src/lib/ipo-content/validate";
import { installFinancialsFromDatabase } from "../src/lib/financials/test-db";
import { installIpoLiveFromDatabase } from "../src/lib/ipo-content/live-db";

const args = process.argv.slice(2);
const withLive = args.includes("--live");
const only = args.find((a) => !a.startsWith("--"));
let bad = 0;
Promise.all([installFinancialsFromDatabase(), withLive ? installIpoLiveFromDatabase() : null]).then(() => {
  for (const r of listIpos()) {
    if (only && r.slug !== only) continue;
    const { structural, prose } = withLive ? validateIpoParts(r) : { structural: validateIpo(r), prose: [] };
    bad += structural.length;
    console.log(`${structural.length ? "FAIL" : prose.length ? "RERUN" : "ok  "} ${r.slug}`);
    for (const m of structural) console.log(`     - ${m}`);
    for (const m of prose) console.log(`     - rerun needed: ${m}`);
  }
  process.exit(bad ? 1 : 0);
});
