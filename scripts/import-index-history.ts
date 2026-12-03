// Imports NSE's Historical Data CSV export of an index into the price store, for the days before
// our own bars begin (KEEP_BEFORE in src/lib/prices/refresh.ts), which no refresh ever deletes.
//
//   npx tsx scripts/import-index-history.ts --key=NIFTYMIDCAP150.NS --file=data/index-history/niftymidcap150.csv           count only
//   npx tsx scripts/import-index-history.ts --key=NIFTYMIDCAP150.NS --file=data/index-history/niftymidcap150.csv --apply   write
//
// Prints the database first. Without --apply nothing is written.
import { readFileSync } from "node:fs";
import { parseNseHistory, rowsToImport } from "../src/lib/prices/index-history";
import { KEEP_BEFORE } from "../src/lib/prices/refresh";
import { databaseLabel, scriptPrisma } from "./db";

const args = process.argv.slice(2);
const arg = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);

async function main() {
  const key = arg("key");
  const file = arg("file");
  if (!key || !file) throw new Error("usage: --key=NIFTYMIDCAP150.NS --file=<csv> [--apply]");
  const keepBefore = KEEP_BEFORE[key];
  if (!keepBefore) throw new Error(`${key} has no KEEP_BEFORE date (src/lib/prices/refresh.ts)`);
  console.log(`database: ${databaseLabel()}`);
  const bars = rowsToImport(parseNseHistory(readFileSync(file, "utf8")), keepBefore);
  console.log(`${bars.length} bars to insert for ${key}, ${bars[0]?.t ?? "-"} to ${bars[bars.length - 1]?.t ?? "-"} (before ${keepBefore})`);
  if (!args.includes("--apply")) {
    console.log("Count only. Add --apply to write.");
    return;
  }
  if (!bars.length) return;
  const prisma = scriptPrisma();
  try {
    const data = bars.map((b) => ({ key, day: new Date(`${b.t}T00:00:00Z`), open: b.o, high: b.h, low: b.l, close: b.c, volume: null }));
    const { count } = await prisma.priceBar.createMany({ data, skipDuplicates: true });
    const oldest = await prisma.priceBar.findFirst({ where: { key }, orderBy: { day: "asc" }, select: { day: true } });
    if (oldest) await prisma.priceSeries.update({ where: { key }, data: { firstDay: oldest.day } });
    console.log(`inserted ${count} bars; firstDay ${oldest?.day.toISOString().slice(0, 10)}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
