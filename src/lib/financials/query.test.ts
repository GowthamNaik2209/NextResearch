// The company table's snapshot read (./query.ts) against a stand-in Prisma client: which snapshot
// each company gets, which reads are made, and who is held back. The same read against the real
// database, beside the grouped read it replaced, is ./query-db.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "@/generated/prisma/client";
import { readCompanyTableAt } from "./query";

const day = (s: string) => new Date(`${s}T00:00:00Z`);
const CUTOFF = day("2026-12-04");

const company = (id: string, ticker: string) => ({ id, ticker, screenerSlug: null, externalId: null, financialsNote: null, screenOut: false, financials: [] });
const kpi = (companyId: string, asOf: Date, pe: number | string) => ({
  companyId, asOf, price: 100, marketCap: "Rs 1,000 Cr", pe, bookValue: null, divYield: null, roce: null, roe: null, faceValue: null,
  low52w: null, high52w: null, cagr1y: null, cagr3y: null, cagr5y: null,
});
// What latestBefore's query answers for one company: its latest snapshot on or before the cutoff (numbers as text), or none.
const latestRow = (companyId: string, k: ReturnType<typeof kpi> | null, later = false) => ({
  ...(k ? { ...k, asOf: k.asOf.toISOString(), price: String(k.price), pe: String(k.pe) } : { asOf: null }),
  companyId,
  later,
});

function fakePrisma(o: { onCutoff: ReturnType<typeof kpi>[]; latest: (ids: string[]) => unknown[] }) {
  const calls = { cutoffReads: [] as unknown[], latestIds: [] as string[][] };
  const prisma = {
    company: { findMany: async () => [company("c1", "AAA"), company("c2", "BBB"), company("c3", "CCC"), company("c4", "DDD")] },
    kpiSnapshot: { findMany: async (a: unknown) => (calls.cutoffReads.push(a), o.onCutoff) },
    insurerMetric: { findMany: async () => [] },
    priceBar: { findMany: async () => [] },
    $queryRaw: async (_: TemplateStringsArray, ...values: unknown[]) => {
      const ids = values.find(Array.isArray) as string[];
      calls.latestIds.push(ids);
      return o.latest(ids);
    },
  } as unknown as PrismaClient;
  return { prisma, calls };
}

test("every company with a snapshot on the cutoff: one read by date, no per-company lookups", async () => {
  const { prisma, calls } = fakePrisma({ onCutoff: ["c1", "c2", "c3", "c4"].map((id, i) => kpi(id, CUTOFF, 10 + i)), latest: () => [] });
  const table = await readCompanyTableAt(prisma, CUTOFF);
  assert.deepEqual(Object.keys(table).sort(), ["AAA", "BBB", "CCC", "DDD"]);
  assert.deepEqual(table.BBB.kpi?.[0], 11);
  assert.deepEqual(calls.cutoffReads, [{ where: { asOf: CUTOFF, company: { tracked: true } }, select: (calls.cutoffReads[0] as { select: unknown }).select }]);
  assert.deepEqual(calls.latestIds, [], "nothing left to look up");
});

test("the rest are looked up together: an earlier snapshot is shown, a newer-only company held back, one with none listed bare", async () => {
  const { prisma, calls } = fakePrisma({
    onCutoff: [kpi("c1", CUTOFF, 10)],
    latest: () => [latestRow("c2", kpi("c2", day("2026-12-01"), "21.5")), latestRow("c3", null, true), latestRow("c4", null)],
  });
  const table = await readCompanyTableAt(prisma, CUTOFF);
  assert.deepEqual(calls.latestIds, [["c2", "c3", "c4"]]);
  // c2: its 1 Dec snapshot, read back as numbers like the cutoff's own rows.
  assert.equal(table.BBB.kpi?.[0], 21.5);
  assert.equal(table.BBB.price, table.AAA.price);
  assert.notEqual(table.BBB.asOf, table.AAA.asOf);
  // c3 (an IPO a run is adding) joins when that run publishes; c4 (no snapshots yet) is listed without figures.
  assert.equal("CCC" in table, false);
  assert.equal(table.DDD.kpi, null);
  assert.equal(table.AAA.kpi?.[0], 10);
});

test("no cutoff (no runs recorded): each company's latest, all looked up in one query", async () => {
  const { prisma, calls } = fakePrisma({
    onCutoff: [],
    latest: (ids) => ids.map((id) => latestRow(id, kpi(id, day("2026-12-03"), 5))),
  });
  const table = await readCompanyTableAt(prisma, null);
  assert.deepEqual(calls.cutoffReads, [], "no date to read by");
  assert.deepEqual(calls.latestIds, [["c1", "c2", "c3", "c4"]]);
  assert.equal(Object.keys(table).length, 4);
  assert.equal(table.CCC.kpi?.[0], 5);
});
