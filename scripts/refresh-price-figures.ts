// The price figures by hand (src/lib/prices/figures-refresh.ts): the first fill after the
// 20261211120000_price_figures migration, or catching up when the afternoon top-up couldn't write them.
// The site writes them by itself once each trading day's bars are in (src/app/api/prices/refresh).
//
//   npx tsx scripts/refresh-price-figures.ts           status only: what is stored (no writes)
//   npx tsx scripts/refresh-price-figures.ts --apply   work out every series' figures to the Nifty's last close and store them
//   npx tsx scripts/refresh-price-figures.ts --apply --force   rewrite a day already finished, or write
//                                                              one whose price run isn't finished yet
//
// Writes go to DATABASE_URL (.env); the run prints which database first. The site's company table
// picks the new day up within about 15 minutes (the data check; a cron run expires it at once).
import "dotenv/config";
import { figuresDay, refreshPriceFigures } from "../src/lib/prices/figures-refresh";
import { databaseLabel, scriptPrisma } from "./db";

const APPLY = process.argv.includes("--apply");
const FORCE = process.argv.includes("--force");
const prisma = scriptPrisma();

async function main() {
  console.log(`database: ${databaseLabel()}`);
  const runs = await prisma.priceFigureRun.findMany({ orderBy: { day: "desc" }, take: 5 });
  for (const r of runs) console.log(`run ${r.day.toISOString().slice(0, 10)}: ${r.total} series, ${r.finishedAt ? `finished ${r.finishedAt.toISOString()}` : "not finished"}`);
  if (!runs.length) console.log("no runs stored");
  console.log(`the Nifty 50's last stored close: ${(await figuresDay(prisma)) ?? "none"}`);
  if (!APPLY) return console.log("status only; --apply to write");
  const res = await refreshPriceFigures(prisma, { force: FORCE, log: (s) => process.stdout.write(`\r${s}   `) });
  console.log(`\n${JSON.stringify(res)}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
