import assert from "node:assert/strict";
import { before, test } from "node:test";
import { findSupplierByTicker, listSectors } from "./index";
import { buildIdeas, listCompanyMetrics, listNews, sectorNumbers } from "./insights";
import { buildSearchIndex, getPlatformStats } from "./stats";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";

// Company figures come from the database (DATABASE_URL), as in the app.
before(installFinancialsFromDatabase);

test("every idea screen is non-empty, short, and states its rule", () => {
  const ideas = buildIdeas();
  assert.ok(ideas.length >= 3);
  for (const idea of ideas) {
    assert.ok(idea.rule.length > 10, `${idea.id} should explain its rule`);
    assert.ok(idea.rows.length > 0 && idea.rows.length <= 5);
  }
});

test("no stock screen lists a company with a one-off year, and each rule says so", () => {
  const flagged = new Set(listCompanyMetrics().filter((c) => c.outlier).map((c) => c.name));
  // The detector's anchor cases are in the table and flagged (src/lib/baskets/outliers.ts).
  for (const t of ["TATASTEEL", "JSWSTEEL", "NAUKRI", "SPARC"]) assert.ok(listCompanyMetrics().find((c) => c.ticker === t)?.outlier, t);
  for (const idea of buildIdeas()) {
    assert.ok(idea.rule.includes("One-off years left out."), idea.id);
    for (const r of idea.rows) assert.ok(!flagged.has(r.name), `${idea.id}: ${r.name}`);
  }
});

test("the ROCE screen is sorted high to low", () => {
  const roce = buildIdeas().find((i) => i.id === "quality")!;
  const values = roce.rows.map((r) => parseFloat(r.value));
  assert.deepEqual(values, [...values].sort((a, b) => b - a));
});

test("news is newest-first and never dated in the future", () => {
  const news = listNews();
  assert.ok(news.length > 0);
  for (let i = 1; i < news.length; i++) assert.ok(news[i - 1].ts >= news[i].ts);
  assert.ok(news.every((n) => n.ts <= Date.now()));
});

test("platform stats and per-sector numbers are derived from the content", () => {
  const stats = getPlatformStats();
  // The Nifty 50 is an index, not one of the industries and policies the strip counts.
  assert.equal(stats.sectors, listSectors().filter((s) => !s.muted && s.category !== "index").length);
  assert.ok(stats.listed > 0 && stats.listed <= stats.companies);
  // "N listed companies across M industries and policies" counts only the companies on those maps.
  const onMaps = new Set(listSectors().filter((s) => !s.muted && s.category !== "index").flatMap((s) => Object.values(s.suppliers)).filter((x) => x.listed).map((x) => x.f?.ticker ?? x.name));
  assert.equal(stats.mapped, onMaps.size);
  assert.ok(stats.mapped < stats.listed, "the indices hold companies that are on no map");
  const n = sectorNumbers("datacenter");
  assert.ok(n.medianPe != null && n.medianRoce != null && n.combinedRevenueCr != null);
});

test("the search index has one row per company, with short-name aliases", () => {
  const rows = buildSearchIndex().filter((r) => r.kind === "company");
  const hrefs = rows.map((r) => r.href);
  assert.equal(new Set(hrefs).size, hrefs.length);
  const lt = rows.find((r) => r.label === "Larsen & Toubro");
  assert.ok(lt?.aliases?.includes("l&t"));
  // An old name finds the company, typed in any case (search lower-cases the term).
  assert.ok(rows.find((r) => r.label === "LTM")?.aliases?.includes("ltimindtree"));
});

test("findSupplierByTicker is the allowlist for the live API: known listed tickers only", () => {
  assert.equal(findSupplierByTicker("VOLTAS")?.name, "Voltas");
  assert.equal(findSupplierByTicker("NOT_A_TICKER"), null);
  assert.equal(findSupplierByTicker("../etc/passwd"), null);
});
