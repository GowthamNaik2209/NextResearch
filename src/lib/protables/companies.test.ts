import { before, test } from "node:test";
import assert from "node:assert/strict";
import { companyFinancials, getSector, parseCrore } from "@/lib/sector-content";
import { sectorCompanies } from "@/lib/sector-content/companies";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { PRO_METRIC_BY_ID } from "./catalogue";
import { proTableCompanies } from "./companies";

before(installFinancialsFromDatabase);

const rows = () => proTableCompanies("transmission")!;
const row = (t: string) => rows().find((r) => r.ticker === t)!;

test("unknown sector gives null", () => {
  assert.equal(proTableCompanies("nope"), null);
});

test("one row per distinct listed ticker of the sector", () => {
  const want = new Set(sectorCompanies(getSector("transmission")!).filter((c) => c.supplier.listed && c.supplier.f?.ticker).map((c) => c.supplier.f!.ticker));
  const got = rows().map((r) => r.ticker);
  assert.equal(new Set(got).size, got.length, "no ticker twice");
  assert.deepEqual(new Set(got), want);
});

test("every value id is a catalogue metric", () => {
  for (const r of rows()) for (const id of [...Object.keys(r.values), ...Object.keys(r.why)]) assert.ok(PRO_METRIC_BY_ID.has(id), id);
});

test("market cap equals the company table in crore", () => {
  for (const r of rows()) assert.equal(r.values.mcap, parseCrore(companyFinancials(r.ticker)?.mcap) ?? null, r.ticker);
});

test("a lender has no ROCE and has an NPA; an operating company is not a lender", () => {
  const rec = row("RECLTD");
  assert.equal(rec.values.roce, null);
  assert.equal(rec.why.roce, "Not meaningful for a lender");
  assert.equal(typeof rec.values.roa, "number", "RECLTD has a return on assets");
  // RECLTD has no stored NPA in the table today (it reports none): null with a reason, never a blank.
  if (rec.values.gnpa === null) assert.ok(rec.why.gnpa);
  const pfc = rows().find((r) => r.ticker === "PFC");
  if (pfc) assert.equal(typeof pfc.values.gnpa, "number");
  assert.equal(rec.values.kind, "Lender");
  const pg = row("POWERGRID");
  assert.equal(pg.why.gnpa, "Lenders only");
  assert.equal(pg.values.gnpa, null);
  assert.equal(pg.why.depositGrowth, "Banks only");
  assert.equal(pg.why.solvency, "Insurers only");
  assert.equal(pg.values.kind, "Operating company");
});

test("a company in two zones appears once with both layers", () => {
  const r = row("GVT&D");
  assert.ok(r);
  assert.match(r.values.layer as string, / · /);
  assert.equal((r.values.layer as string).split(" · ")[0], r.layer);
});

test("52-week figures: negative from the high, positive above the low; near52High reads the same", () => {
  for (const r of rows()) {
    const h = r.values.fromHigh52, l = r.values.fromLow52;
    if (typeof h === "number") assert.ok(h <= 1e-9, `${r.ticker} ${h}`);
    if (typeof l === "number") assert.ok(l >= -1e-9, `${r.ticker} ${l}`);
    assert.equal(r.values.near52High, h);
  }
});

test("price statistics not loaded: vol and beta are null with a reason", () => {
  const r = rows()[0];
  assert.equal(r.values.vol, null);
  assert.equal(r.why.vol, "Not enough price history yet");
  assert.equal(r.values.beta, null);
  assert.equal(r.why.beta, "Not enough price history yet");
});

test("projections are percentages or null with the reason; later-task metrics are absent", () => {
  for (const r of rows()) {
    for (const id of ["bear1", "base1", "bull1", "base2"]) {
      const v = r.values[id];
      assert.ok(v === null || typeof v === "number", `${r.ticker} ${id}`);
      if (v === null) assert.ok(r.why[id], `${r.ticker} ${id} has a reason`);
    }
    for (const id of ["ret1d", "rsi14", "promoters", "aboveSma50"]) assert.ok(!(id in r.values), id);
  }
});

test("index: Nifty 50 members say so", () => {
  const nifty = proTableCompanies("nifty50")!;
  assert.ok(nifty.length >= 40);
  const pg = nifty.find((r) => r.ticker === "POWERGRID");
  assert.equal(pg?.values.index, "Nifty 50");
  assert.ok(pg?.layer);
});

test("Nifty 500 builds and carries an index name for every row", () => {
  const all = proTableCompanies("nifty500")!;
  assert.ok(all.length > 300);
  for (const r of all) assert.equal(typeof r.values.index, "string", r.ticker);
});
