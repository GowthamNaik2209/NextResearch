// Regenerates prisma/seed-source/ (`npm run db:extract`) straight from
// src/lib/sector-content/products.ts: extracted.json holds the content's companies (names,
// roles, sector links) for the seed, and news.json holds the curated news the app reads
// (kept apart so the app doesn't bundle the large company file) - no figures, which live
// only in the database. Run it when products.ts gains sectors, companies or news, then
// `npm run db:seed` to sync company rows.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PRODUCTS, NEWS, ASOF, SRC, NEWS_ASOF } from "../src/lib/sector-content/products";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const sectorKeys = Object.keys(PRODUCTS).filter((k) => k !== "_comingSoon");
console.log(`Extracted ${sectorKeys.length} sectors: ${sectorKeys.join(", ")}`);

const out = {
  asOf: ASOF,
  src: SRC,
  sectors: sectorKeys.map((key) => {
    const p = (PRODUCTS as Record<string, { suppliers: unknown }>)[key];
    return { key, suppliers: p.suppliers };
  }),
};

const outPath = path.join(__dirname, "seed-source/extracted.json");
fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
console.log(`Wrote ${outPath}`);

const newsPath = path.join(__dirname, "seed-source/news.json");
fs.writeFileSync(newsPath, JSON.stringify({ newsAsOf: NEWS_ASOF, news: NEWS }, null, 2));
console.log(`Wrote ${newsPath}`);
