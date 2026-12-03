// Freezes today's Nifty 50 what-if scenarios, the whole Nifty 50 sector (JSON round-trip: functions
// drop out, figures are the unloaded placeholders) and every listed company's home sector as fixtures, so
// later refactors can be proven harmless by src/lib/sector-content/baseline.test.ts. Read-only, no database.
//
//   npx tsx scripts/snapshot-index-baseline.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { getSector, primarySector } from "../src/lib/sector-content/index";
import { listCompanyPages } from "../src/lib/sector-content/companies";
import { listScenarios } from "../src/lib/sector-content/scenarios";

const dir = resolve(__dirname, "../src/lib/sector-content/__fixtures__");
mkdirSync(dir, { recursive: true });

const homes: Record<string, string> = {};
for (const p of listCompanyPages().map((c) => c.ticker).sort()) {
  const slug = primarySector(p);
  if (slug) homes[p] = slug;
}

writeFileSync(resolve(dir, "homes.json"), JSON.stringify(homes, null, 2) + "\n");
writeFileSync(
  resolve(dir, "nifty50-scenarios.json"),
  JSON.stringify(JSON.parse(JSON.stringify(listScenarios("nifty50"))), null, 2) + "\n",
);
writeFileSync(
  resolve(dir, "nifty50-sector.json"),
  JSON.stringify(JSON.parse(JSON.stringify(getSector("nifty50"))), null, 2) + "\n",
);
console.log(`homes: ${Object.keys(homes).length} tickers; nifty50 scenarios: ${listScenarios("nifty50").length}`);
