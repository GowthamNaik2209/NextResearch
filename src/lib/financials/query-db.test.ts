// The company table's snapshot read (./query.ts kpisOn + latestBefore) against the real database
// (DATABASE_URL, .env; read-only), beside the grouped read it replaced (the latest asOf per company
// over every snapshot, and a count of all snapshots to find companies with only newer ones): every
// company gets the same snapshot, and the same companies are held back.
import "dotenv/config";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { kpisOn, latestBefore, readPublishedCutoff, type TableKpi } from "./query";

let prisma: PrismaClient;
before(() => {
  if (!process.env.DATABASE_URL) throw new Error("This test reads the company table: set DATABASE_URL (see .env.example)");
  prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
});
after(() => prisma?.$disconnect());

const COLUMNS = ["price", "marketCap", "pe", "bookValue", "divYield", "roce", "roe", "faceValue", "low52w", "high52w", "cagr1y", "cagr3y", "cagr5y"] as const;
// As the table reads each figure (rows.ts num): the number, whatever form the read gave it in.
const figures = (k: TableKpi) => [k.asOf.toISOString(), ...COLUMNS.map((c) => (k[c] == null ? null : c === "marketCap" ? k[c] : Number(k[c]!.toString())))];

/** The read as it was: groupBy _max(asOf), then those rows, and _count of every snapshot per company. */
async function groupedRead(cutoff: Date | null) {
  const latest = await prisma.kpiSnapshot.groupBy({ by: ["companyId"], where: { company: { tracked: true }, ...(cutoff ? { asOf: { lte: cutoff } } : {}) }, _max: { asOf: true } });
  const rows = latest.length
    ? await prisma.kpiSnapshot.findMany({
        where: { OR: latest.map((l) => ({ companyId: l.companyId, asOf: l._max.asOf! })) },
        select: { companyId: true, asOf: true, ...Object.fromEntries(COLUMNS.map((c) => [c, true])) },
      })
    : [];
  const counts = await prisma.company.findMany({ where: { tracked: true }, select: { id: true, _count: { select: { kpis: true } } } });
  const kpis = new Map(rows.map((r) => [r.companyId, r as unknown as TableKpi]));
  return { kpis, heldBack: new Set(counts.filter((c) => !kpis.has(c.id) && c._count.kpis > 0).map((c) => c.id)) };
}

async function newRead(cutoff: Date | null) {
  const ids = (await prisma.company.findMany({ where: { tracked: true }, select: { id: true } })).map((c) => c.id);
  const onCutoff = await kpisOn(prisma, cutoff);
  const rest = await latestBefore(prisma, ids.filter((id) => !onCutoff.has(id)), cutoff);
  return { kpis: new Map([...onCutoff, ...rest.kpis]), heldBack: rest.later, onCutoff: onCutoff.size };
}

test("each company's snapshot and the held-back companies match the grouped read (published day, no cutoff, a month back)", async () => {
  const published = await readPublishedCutoff(prisma);
  assert.ok(published, "a published run");
  const monthBack = new Date(published.getTime() - 30 * 86_400_000);
  for (const [name, cutoff] of [["published", published], ["none", null], ["month back", monthBack]] as const) {
    const [was, now] = [await groupedRead(cutoff), await newRead(cutoff)];
    assert.deepEqual([...now.kpis.keys()].sort(), [...was.kpis.keys()].sort(), `${name}: the same companies have a snapshot`);
    for (const [id, k] of was.kpis) assert.deepEqual(figures(now.kpis.get(id)!), figures(k), `${name}: ${id}`);
    assert.deepEqual([...now.heldBack].sort(), [...was.heldBack].sort(), `${name}: the same companies held back`);
    // Not vacuous: hundreds of companies (fewer a month back), and on the published day nearly all read by date.
    assert.ok(now.kpis.size > 300, `${name}: ${now.kpis.size} companies`);
    if (name === "published") assert.ok(now.onCutoff > now.kpis.size * 0.9, `published: ${now.onCutoff} of ${now.kpis.size} read by date`);
  }
});
