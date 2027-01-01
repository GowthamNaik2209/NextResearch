import { before, test } from "node:test";
import assert from "node:assert/strict";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { resolveMix } from "@/lib/mix/resolve";
import type { ProDeps } from "./build";
import { getSector } from "@/lib/sector-content";
import { mainSector, proTableCompanies } from "./companies";
import { buildMixTable, type MixDeps } from "./mix";
import type { ProTableData } from "./state";

before(installFinancialsFromDatabase);

const AS_OF = { figures: "2026-12-31", prices: "2026-12-31", holdings: "2026-09-30" };
/** An industry's table as its page has it, every row marked with the table it came from. */
const tableOf = (slug: string, over: Partial<ProTableData> = {}): ProTableData => ({
  slug, name: slug, asOf: AS_OF, pending: [], partial: false, ...over,
  rows: proTableCompanies(slug)!.map((r) => ({ ...r, values: { ...r.values, rsi14: 55, from: slug } })),
});
const asked: string[] = [];
const market: ProDeps = {
  loadBasket: async (tickers) => (asked.push(...tickers), { stocks: [], missing: tickers, nifty: [{ t: "2026-12-31", c: 25_000 }] }),
  holdings: async () => new Map(),
  storedSeries: () => "none",
  budgetMs: 500,
};
const deps = (over: Partial<MixDeps> = {}): MixDeps => ({ table: async (s) => tableOf(s), kept: async () => null, market, ...over });
const build = async (mix: string[], d: MixDeps) => {
  asked.length = 0;
  const { picks, tickers } = await resolveMix(mix, "pro", null);
  return { data: await buildMixTable(picks, tickers, d), tickers };
};

test("two industries and a stock make one table, each company once, with its main industry", async () => {
  const { data, tickers } = await build(["industry:defenceproc", "industry:railways", "stock:TATAPOWER"], deps());
  assert.deepEqual(data.rows.map((r) => r.ticker), tickers);
  assert.equal(new Set(tickers).size, tickers.length);
  for (const r of data.rows) {
    const main = mainSector(r.ticker)!;
    assert.equal(r.values.industry, main.category ? null : main.name, r.ticker);
    if (main.category) assert.ok(r.why.industry, r.ticker);
  }
  assert.deepEqual(asked, ["TATAPOWER"], "only the company no table holds has its prices read");
  assert.equal(data.name, `${getSector("defenceproc")!.name} + ${getSector("railways")!.name} + Tata Power`);
});

test("a company's layer and exposure are its main industry's, whichever pick it came from", async () => {
  const { data } = await build(["industry:nifty50", "industry:railways"], deps());
  let checked = 0;
  for (const r of data.rows) {
    const main = mainSector(r.ticker)!;
    const there = proTableCompanies(main.slug)!.find((x) => x.ticker === r.ticker)!;
    for (const id of ["layer", "exposure", "strength"]) assert.equal(r.values[id], there.values[id], `${r.ticker} ${id}`);
    assert.equal(r.layer, there.layer);
    assert.equal(r.values.rsi14, 55, "the chart readings stay the ones already read");
    checked++;
  }
  assert.ok(checked > 50);
});

test("the order of the picks changes no figure", async () => {
  const d = deps({ table: async (s) => { const t = tableOf(s); return { ...t, rows: t.rows.map((r) => ({ ...r, values: { ...r.values, from: null } })) }; } });
  const a = (await build(["industry:railways", "industry:naval", "industry:defenceproc"], d)).data.rows;
  const b = new Map((await build(["industry:defenceproc", "industry:naval", "industry:railways"], d)).data.rows.map((r) => [r.ticker, r]));
  assert.equal(a.length, b.size);
  for (const r of a) assert.deepEqual(r, b.get(r.ticker), r.ticker);
  // BHEL carries a note in Naval alone: its own industry has none, so neither does the mix.
  const bhel = a.find((r) => r.ticker === "BHEL")!;
  assert.deepEqual(bhel.flag, proTableCompanies(mainSector("BHEL")!.slug)!.find((r) => r.ticker === "BHEL")!.flag);
});

test("size rank and share of revenue run over the companies showing", async () => {
  const { data } = await build(["industry:railways", "industry:naval"], deps());
  const ranks = data.rows.map((r) => r.values.sizeRank).filter((v) => v != null).sort((a, b) => Number(a) - Number(b));
  assert.deepEqual(ranks, ranks.map((_, i) => i + 1));
  const share = data.rows.reduce((n, r) => n + Number(r.values.revShare ?? 0), 0);
  assert.ok(Math.abs(share - 100) < 1e-6, String(share));
});

test("building a mix leaves the kept tables as they were", async () => {
  const rail = tableOf("railways");
  const was = structuredClone(rail);
  await build(["industry:railways", "industry:naval"], deps({ table: async (s) => (s === "railways" ? rail : tableOf(s)) }));
  assert.deepEqual(rail, was);
});

test("single stocks come from their industry's table when it is kept today", async () => {
  const main = mainSector("TATAPOWER")!.slug;
  const { data } = await build(["stock:TATAPOWER", "stock:BEL"], deps({ kept: async (s) => (s === main ? tableOf(s) : null) }));
  assert.equal(data.rows[0].values.rsi14, 55);
  assert.deepEqual(asked, ["BEL"]);
  assert.equal(data.rows.length, 2);
});

test("a mix is part-loaded while any of its tables is, and lists only its own waiting companies", async () => {
  const slow = (s: string) => tableOf(s, s === "railways" ? { partial: true, pending: ["RVNL", "NOTHERE"] } : {});
  const { data } = await build(["industry:railways", "industry:naval"], deps({ table: async (s) => slow(s) }));
  assert.equal(data.partial, true);
  assert.deepEqual(data.pending, ["RVNL"]);
  const whole = await build(["industry:railways", "industry:naval"], deps());
  assert.equal(whole.data.partial, false);
});
