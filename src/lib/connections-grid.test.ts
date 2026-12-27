import { test } from "node:test";
import assert from "node:assert/strict";
import { footprintScore, listConnectedCompanies } from "@/lib/sector-content/exposure";
import { getSector, strengthPoints } from "@/lib/sector-content";
import { buildConnectionsGrid } from "./connections-grid-data";
import { CONNECTIONS_FIRST, gridRows, industriesByShare, searchEntries, selectRows, shareSentence, shareWord, squareText, stepHref, type GridData } from "./connections-grid";

const data = buildConnectionsGrid();
const rows = gridRows(data);

test("the grid holds the same companies, chains and exposure score as the connected list", () => {
  const list = listConnectedCompanies();
  assert.equal(rows.length, list.length);
  assert.ok(rows.length > CONNECTIONS_FIRST, "more companies than the first screen");
  for (const [n, c] of list.entries()) {
    const row = rows[n];
    assert.equal(row.ticker, c.ticker, "same order: most chains first");
    assert.equal(row.name, c.name);
    assert.equal(row.chains, c.sectors.length, `${c.ticker}: chains`);
    assert.equal(row.score, footprintScore(c), `${c.ticker}: exposure score`);
    assert.equal(row.steps.length, c.sectors.reduce((sum, s) => sum + s.zones.length, 0), `${c.ticker}: every step`);
    // A square is the company's strongest step in that industry.
    for (const s of c.sectors) {
      const i = data.industries.findIndex((x) => x.slug === s.sectorSlug);
      assert.ok(i >= 0, `${s.sectorSlug} is a column`);
      assert.equal(row.cells[i], Math.max(...s.zones.map((z) => strengthPoints(z.exposureStrength))), `${c.ticker} in ${s.sectorSlug}`);
    }
    assert.equal(row.cells.filter((x) => x > 0).length, c.sectors.length, `${c.ticker}: no square outside its industries`);
  }
});

test("columns are the industries connected companies earn in, the fullest first, none of them an index", () => {
  assert.equal(new Set(data.industries.map((x) => x.slug)).size, data.industries.length);
  for (const [i, x] of data.industries.entries()) {
    assert.notEqual(x.category, "index", `${x.slug}: an index is not a chain`);
    assert.equal(x.count, rows.filter((r) => r.cells[i] > 0).length, `${x.slug}: count`);
    assert.ok(x.count > 0 && x.name && x.short);
    if (i) assert.ok(data.industries[i - 1].count >= x.count, "fullest first");
  }
});

test("every step links to a real layer of its industry and a company key that sector knows", () => {
  for (const r of rows)
    for (const s of r.steps) {
      const industry = data.industries[s.i];
      const sector = getSector(industry.slug);
      assert.ok(sector, industry.slug);
      const zone = sector.zones.find((z) => z.id === s.zone);
      assert.ok(zone, `${r.ticker}: ${industry.slug} has layer ${s.zone}`);
      assert.equal(zone.label, s.label);
      assert.ok(sector.suppliers[s.key], `${r.ticker}: ${industry.slug} has company ${s.key}`);
      assert.ok(zone.suppliers.some((l) => (typeof l === "string" ? l : l.key) === s.key), `${r.ticker}: ${s.key} sits in ${industry.slug}/${s.zone}`);
      assert.equal(stepHref(industry, s), `/sector/${industry.slug}/explore?zone=${encodeURIComponent(s.zone)}&company=${encodeURIComponent(s.key)}`);
      assert.ok(s.role === -1 || data.roles[s.role], "a role label");
    }
});

// A small hand-made grid: A is in three industries, B and C in two.
const small: GridData = {
  industries: [
    { slug: "x", name: "Ex", short: "Ex", category: "sector", count: 3 },
    { slug: "y", name: "Why", short: "Why", category: "policy", count: 2 },
    { slug: "z", name: "Zed", short: "Zed", category: "sector", count: 2 },
  ],
  roles: ["Direct supplier"],
  companies: [
    { ticker: "A", name: "Alpha", score: 4, steps: [{ i: 0, zone: "x1", label: "Ex one", role: 0, lv: 1, key: "a" }, { i: 1, zone: "y1", label: "Why one", role: -1, lv: 2, key: "a" }, { i: 2, zone: "z1", label: "Zed one", role: 0, lv: 1, key: "a" }] },
    { ticker: "B", name: "Beta", score: 6, steps: [{ i: 0, zone: "x1", label: "Ex one", role: 0, lv: 3, key: "b" }, { i: 0, zone: "x2", label: "Ex two", role: 0, lv: 1, key: "b2" }, { i: 1, zone: "y1", label: "Why one", role: 0, lv: 2, key: "b" }] },
    { ticker: "C", name: "Gamma", score: 2, steps: [{ i: 0, zone: "x2", label: "Ex two", role: 0, lv: 1, key: "c" }, { i: 2, zone: "z1", label: "Zed one", role: 0, lv: 1, key: "c" }] },
  ],
};
const smallRows = gridRows(small);
const tickers = (view: Parameters<typeof selectRows>[1]) => selectRows(smallRows, view).map((r) => r.ticker);

test("sorts: most chains, or highest exposure score", () => {
  assert.deepEqual(tickers({ sort: "chains", min: 1, industry: null }), ["A", "B", "C"]);
  assert.deepEqual(tickers({ sort: "score", min: 1, industry: null }), ["B", "A", "C"]);
  // selectRows never reorders the list it was given.
  assert.deepEqual(smallRows.map((r) => r.ticker), ["A", "B", "C"]);
});

test("share filter: a company's strongest step anywhere, or in the picked industry", () => {
  assert.deepEqual(tickers({ sort: "chains", min: 2, industry: null }), ["A", "B"]);
  assert.deepEqual(tickers({ sort: "chains", min: 3, industry: null }), ["B"]);
  assert.deepEqual(tickers({ sort: "chains", min: 1, industry: 2 }), ["A", "C"]);
  assert.deepEqual(tickers({ sort: "chains", min: 1, industry: 0 }), ["A", "B", "C"]);
  assert.deepEqual(tickers({ sort: "chains", min: 2, industry: 0 }), ["B"], "B is high in Ex; A is medium only elsewhere");
  assert.deepEqual(tickers({ sort: "chains", min: 2, industry: 2 }), []);
});

test("a square's words name the share, the step and the industry", () => {
  const [a, b] = smallRows;
  assert.equal(squareText(a, 1, small), "Medium share: Why one, Why");
  assert.equal(squareText(b, 0, small), "High share: Ex one (and 1 more step at a lower share), Ex");
  assert.equal(squareText(a, 2, small), "Low share: Zed one, Zed");
  assert.equal(squareText(b, 2, small), "", "no square, no words");
  assert.deepEqual([1, 2, 3].map((lv) => shareWord(lv as 1 | 2 | 3)), ["Low", "Medium", "High"]);
});

test("a company's industries by share, strongest first", () => {
  const [a, b] = smallRows;
  assert.deepEqual(industriesByShare(a, small).map(([lv, list]) => [lv, list.map((x) => x.slug)]), [[2, ["y"]], [1, ["x", "z"]]]);
  assert.equal(shareSentence(a, small), "Medium share: Why. Low share: Ex, Zed.");
  assert.equal(shareSentence(b, small), "High share: Ex. Medium share: Why.");
});

test("the search box finds every company (by its industries too) and every column", () => {
  const entries = searchEntries(small);
  assert.deepEqual(entries.map((e) => e.key), ["c:A", "c:B", "c:C", "s:x", "s:y", "s:z"]);
  assert.equal(entries[1].sub, "B · Ex, Why", "an industry is named once, however many steps");
  const why = entries[4];
  assert.ok(why.kind === "sector" && why.category === "policy" && why.href === "/sector/y");
  assert.equal(why.sub, "2 connected companies");
  const real = searchEntries(data);
  assert.equal(real.length, data.companies.length + data.industries.length);
  assert.equal(new Set(real.map((e) => e.key)).size, real.length);
});
