// Rebuilds one Daily edition that is already out (by hand, with the owner's OK: it writes to the shared live database).
// Usage: npx tsx scripts/rebuild-daily.ts <covered day YYYY-MM-DD> [--apply]
// Without --apply nothing is written: it prints what the edition would hold. With it, the stored edition is replaced
// (its publish instant and week ahead kept) and the filings and headlines it uses are marked as used by it.
// The site caches a published edition for a day: bump the key in src/lib/daily/page-data.ts and deploy to show it now.
import "dotenv/config";
import { AsyncLocalStorage } from "node:async_hooks";
import { prisma } from "@/lib/prisma";

// Next's server sets this up before any of its cache code runs.
(globalThis as unknown as { AsyncLocalStorage: unknown }).AsyncLocalStorage = AsyncLocalStorage;

// Outside the Next server, unstable_cache has no data cache: a no-op one makes every cached read a fresh read.
(globalThis as unknown as { __incrementalCache: unknown }).__incrementalCache = {
  isOnDemandRevalidate: false,
  generateSimpleCacheKey: async (k: string) => k,
  get: async () => null,
  set: async () => undefined,
};

async function main() {
  const { buildEdition } = await import("@/lib/daily/build");
  const covers = process.argv[2];
  const apply = process.argv.includes("--apply");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(covers ?? "")) throw new Error("usage: rebuild-daily.ts <YYYY-MM-DD> [--apply]");
  // 11:15 pm IST on the covered day, when the nightly build runs.
  const now = new Date(`${covers}T23:15:00+05:30`);
  const res = await buildEdition(now, { rebuild: { dryRun: !apply } });
  console.log(JSON.stringify({ apply, status: res.status, covers: res.covers, notes: res.notes }, null, 2));
  if (res.data) {
    const d = res.data;
    console.log("sections:", Object.keys(d).join(", "));
    console.log("lead:", d.lead?.headline, "|", d.lead?.dek);
    console.log("closed:", JSON.stringify(d.closed));
    console.log("preview:", d.preview?.articles.map((a) => `${a.headline} (${a.source}, ${a.publishedAt})`));
    console.log("spotlight:", d.spotlight?.slug ?? null);
    console.log("in 30 seconds:", d.brief30);
    console.log("stories:", d.stories?.map((s) => s.headline));
    console.log("after the bell:", d.afterBell?.map((f) => `${f.companyName}: ${f.subject} [${f.sizeLine ?? ""}]`));
  }
}
main().finally(() => prisma.$disconnect());
