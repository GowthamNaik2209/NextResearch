// Nifty 500 coverage: what share of the index is in a live module (industry, policy or index) on the
// platform. Run at the start and end of every wave. Read-only, no database.
//
//   npx tsx scripts/check-index-coverage.ts
//   npx tsx scripts/check-index-coverage.ts --industry="Capital Goods"
//   npx tsx scripts/check-index-coverage.ts --index=niftysmallcap250   (nifty500 | niftymidcap150 | niftysmallcap250)
// With --industry= only that industry's lines print; the final line still reports the whole index.
//
// Source of data/nifty500.csv: https://niftyindices.com/IndexConstituent/ind_nifty500list.csv
// Refresh: download that file over data/nifty500.csv (columns: Company Name,Industry,Symbol,Series,ISIN Code).
// "In a live module" = a listed supplier with a ticker in any non-muted sector of the registry.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { listSectors } from "../src/lib/sector-content/index";
import { indexCoverage, readConstituents } from "../src/lib/sector-content/index-coverage";

function main() {
  const slug = process.argv.find((a) => a.startsWith("--index="))?.slice("--index=".length) ?? "nifty500";
  const rows = readConstituents(readFileSync(resolve(__dirname, `../data/${slug}.csv`), "utf8"));

  const covered = new Set<string>();
  for (const s of listSectors().filter((x) => !x.muted))
    for (const sup of Object.values(s.suppliers)) if (sup.listed && sup.f?.ticker) covered.add(sup.f.ticker);

  // Matched without case; the message repeats the industry as typed.
  const typed = process.argv.find((a) => a.startsWith("--industry="))?.slice("--industry=".length);
  const arg = typed?.toLowerCase();
  const r = indexCoverage(rows, covered);
  if (arg && !r.industries.some((i) => i.industry.toLowerCase() === arg)) {
    console.log(`Unknown industry "${typed}". Known: ${r.industries.map((i) => i.industry).sort().join("; ")}`);
    process.exitCode = 1;
    return;
  }
  for (const i of r.industries) {
    if (arg && i.industry.toLowerCase() !== arg) continue;
    console.log(`${i.industry}: ${i.covered}/${i.total}`);
    if (i.missing.length) console.log(`  missing: ${i.missing.join(", ")}`);
  }
  console.log(`${slug} coverage: ${r.covered}/${r.total} (${r.percent}%)`);
}

main();
