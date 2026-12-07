import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOKALIKE_DIST, LOWER_IS_BETTER, POOL_METRICS, RANKED_MIN_REVENUE, companyValue, countedCompanies, distinctLayerColors, figuresPending, groupValue, layerPools, layerShares, metricApplies, metricAppliesTo, metricKind, poolMetric, poolMetricsFor, poolTakeaway, shares, swampLine, type IndustryPools, type PoolCompany } from "./pools";

// Fixtures shaped like the solar modules industry's FY26 figures (₹ Cr: [FY25, FY26]).
const co = (ticker: string, layer: string, rev: [number, number], np: [number, number], mcapCr: number, extra: Partial<PoolCompany> = {}): PoolCompany => ({
  ticker,
  name: ticker,
  layer,
  rev,
  np,
  mcapCr,
  roce: 20,
  ...extra,
});

const none = new Set<string>();

const pools: IndustryPools = {
  slug: "solar",
  year: "FY26",
  asOf: "30 Oct 2026",
  layers: [
    { name: "Glass", color: "#C99A2E" },
    { name: "Modules", color: "#1E9E76" },
    { name: "EPC", color: "#3D5A80" },
  ],
  companies: [
    co("BORO", "Glass", [1476, 1556], [-87, 127], 5687, { oneOff: "FY25 loss looks one-off" }),
    co("WAAREE", "Modules", [14444, 26537], [1928, 3884], 66161, { roce: 38.4, pe: 15.2 }),
    co("VIKRAM", "Modules", [3415, 4803], [139, 469], 4542, { roce: 30.6, pe: 9.1 }),
    co("ADANI", "Modules", [97895, 100469], [8005, 9951], 349157, { lowExposure: "Large group, most revenue elsewhere" }),
    co("KPI", "EPC", [1735, 2696], [325, 509], 5470),
    co("SW", "EPC", [6302, 7548], [86, -296], 3170, { pe: -10.7 }),
  ],
};

test("a low-exposure company counts only once the viewer adds it", () => {
  assert.equal(countedCompanies(pools, none).length, 5);
  assert.equal(countedCompanies(pools, new Set(["ADANI"])).length, 6);
  // Adding a company that isn't low exposure changes nothing.
  assert.equal(countedCompanies(pools, new Set(["WAAREE"])).length, 5);
  assert.deepEqual(layerPools(pools, new Set(["ADANI"]))[1].counted.map((c) => c.ticker), ["WAAREE", "VIKRAM", "ADANI"]);
  const mods = layerPools(pools, none).find((l) => l.name === "Modules")!;
  assert.deepEqual(mods.counted.map((c) => c.ticker), ["WAAREE", "VIKRAM"]);
  assert.equal(mods.all.length, 3);
});

test("pools add up; a one-off year is left out of profit but not revenue", () => {
  const [glass, mods, epc] = layerPools(pools, none);
  assert.equal(groupValue(mods.counted, "rev"), 26537 + 4803);
  assert.equal(groupValue(glass.counted, "rev"), 1556);
  assert.equal(groupValue(glass.counted, "np"), null);
  assert.equal(companyValue(glass.counted[0], "np"), null);
  // A loss nets off within its layer.
  assert.equal(groupValue(epc.counted, "np"), 509 - 296);
});

test("rates are the layer's own ratio, not an average of its companies'", () => {
  const mods = layerPools(pools, none)[1];
  assert.equal(groupValue(mods.counted, "margin"), (3884 + 469) / (26537 + 4803));
  assert.equal(groupValue(mods.counted, "growth"), (26537 + 4803) / (14444 + 3415) - 1);
  // P/E: market cap over the earnings the table's P/Es imply.
  assert.equal(groupValue(mods.counted, "pe"), (66161 + 4542) / (66161 / 15.2 + 4542 / 9.1));
  assert.equal(groupValue(mods.counted, "roce"), (38.4 + 30.6) / 2);
});

test("P/E needs a profit: a loss-making company or layer has none", () => {
  const sw = pools.companies.find((c) => c.ticker === "SW")!;
  assert.equal(companyValue(sw, "pe"), null);
  assert.equal(groupValue([sw], "pe"), null);
  // Only the one-off company in the layer: no margin or P/E at all.
  assert.equal(groupValue([pools.companies[0]], "margin"), null);
});

test("P/E is the company table's (TTM), the one every page shows; a layer's weighs it by market cap", () => {
  const mods = layerPools(pools, none)[1];
  // A company reads its own table P/E, not market cap over its latest-year profit (66161 / 3884 = 17.0x).
  assert.equal(companyValue(mods.counted[0], "pe"), 15.2);
  // One company: the layer's P/E is that company's.
  assert.ok(Math.abs(groupValue([mods.counted[0]], "pe")! - 15.2) < 1e-9);
  // A company with no latest-year profit in the table but a TTM P/E still counts.
  const noYear: PoolCompany = { ...co("NEWLIST", "Modules", [0, 900], [0, 0], 2000, { pe: 40 }), rev: [null, 900], np: [null, null] };
  assert.equal(companyValue(noYear, "pe"), 40);
  assert.equal(groupValue([...mods.counted, noYear], "pe"), (66161 + 4542 + 2000) / (66161 / 15.2 + 4542 / 9.1 + 2000 / 40));
  // No P/E stored: left out of both sides.
  const noPe = co("NOPE", "Modules", [100, 120], [10, 12], 500);
  assert.equal(companyValue(noPe, "pe"), null);
  assert.ok(Math.abs(groupValue([mods.counted[0], noPe], "pe")! - 15.2) < 1e-9);
});

test("only positive totals take a share of a pool", () => {
  const s = shares([100, 300, -50, null], (v) => v);
  assert.deepEqual(s.map((x) => x.share), [0.25, 0.75, null, null]);
});

test("the takeaway names the layer that keeps the most profit for its revenue, and the least", () => {
  const t = poolTakeaway(layerPools(pools, none))!;
  assert.equal(t.more.layer, "Modules");
  assert.equal(t.less.layer, "EPC");
  assert.ok(t.more.profit! > t.more.revenue);
  assert.ok(t.less.profit! < t.less.revenue);
});

test("the takeaway quotes the bars' own shares", () => {
  const layers = layerPools(pools, none);
  const rev = layerShares(layers, "rev");
  const np = layerShares(layers, "np");
  const t = poolTakeaway(layers)!;
  for (const row of [t.more, t.less]) {
    const i = layers.findIndex((l) => l.name === row.layer);
    assert.equal(row.revenue, rev[i].share);
    assert.equal(row.profit, np[i].share);
  }
});

test("'for its revenue' is a ratio: a small layer with a fat margin beats a big one that is merely above average", () => {
  // Big: 50% of revenue, 60% of profit (+10 points, margin 12%). Small: 5% of revenue, 10% of profit (+5 points, margin 20%).
  const p: IndustryPools = {
    ...pools,
    layers: [
      { name: "Big", color: "#111111" },
      { name: "Small", color: "#222222" },
      { name: "Rest", color: "#333333" },
    ],
    companies: [co("B", "Big", [1, 500], [1, 60], 1), co("S", "Small", [1, 50], [1, 10], 1), co("R", "Rest", [1, 450], [1, 30], 1)],
  };
  const t = poolTakeaway(layerPools(p, none))!;
  assert.equal(t.more.layer, "Small");
  assert.equal(t.less.layer, "Rest");
  assert.equal(t.more.ratio, 0.2);
});

test("a loss-making layer is the least, quoted as a loss, not a share of the profit", () => {
  const p: IndustryPools = { ...pools, companies: pools.companies.filter((c) => c.ticker !== "KPI") };
  const t = poolTakeaway(layerPools(p, none))!;
  assert.equal(t.less.layer, "EPC");
  assert.equal(t.less.profit, null);
  assert.equal(t.less.profitCr, -296);
});

test("a layer that is mostly a one-off year is named and not ranked, not given a different revenue share", () => {
  // A big one-off company in EPC: its revenue is in the revenue bar, its profit isn't in the profit bar.
  const withOneOff: IndustryPools = { ...pools, companies: [...pools.companies, co("BIG", "EPC", [90000, 100000], [500, 40000], 50000, { oneOff: "FY26 profit jump looks one-off" })] };
  assert.equal(poolTakeaway(layerPools(withOneOff, none)), null, "only Modules is left to rank");
  // Glass is all one-off (no profit counted at all): named, not ranked.
  const base = poolTakeaway(layerPools(pools, none))!;
  assert.deepEqual(base.skipped, [{ layer: "Glass", companies: ["BORO"] }]);
  assert.ok([base.more, base.less].every((r) => r.layer !== "Glass"));
});

test("a small one-off company keeps its layer ranked, on the bars' basis, and is listed for the note", () => {
  // TINY: 2% of EPC's revenue, profit left out.
  const p: IndustryPools = { ...pools, companies: [...pools.companies, co("TINY", "EPC", [100, 200], [10, 90], 900, { oneOff: "FY26 jump" })] };
  const layers = layerPools(p, none);
  const t = poolTakeaway(layers)!;
  const epc = [t.more, t.less].find((r) => r.layer === "EPC")!;
  assert.deepEqual(epc.oneOff, ["TINY"]);
  const i = layers.findIndex((l) => l.name === "EPC");
  assert.equal(epc.revenue, layerShares(layers, "rev")[i].share, "revenue share includes TINY, as the bar does");
  assert.equal(epc.ratio, (509 - 296) / (2696 + 7548 + 200));
});

test("look-alike layer colours get distinct shades; the rest keep theirs", () => {
  const ls = [
    { name: "AMCs", color: "#2E86AB" },
    { name: "Distribution", color: "#2E86AB" },
    { name: "Towers", color: "#2E86AB" },
    { name: "Brokers", color: "#B5179E" },
    { name: "Greens 1", color: "#1E9E76" },
    { name: "Greens 2", color: "#2EAA8A" },
  ];
  const out = distinctLayerColors(ls);
  assert.equal(out[3].color, "#B5179E");
  const hexes = out.map((l) => l.color);
  assert.equal(new Set(hexes).size, hexes.length);
  for (const h of hexes) assert.match(h, /^#[0-9A-F]{6}$/);
  // Deterministic, and the input isn't changed.
  assert.deepEqual(distinctLayerColors(ls), out);
  assert.equal(ls[0].color, "#2E86AB");
  // Shades of one colour are steps apart, not hairlines.
  const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).reduce((a, b) => a + b, 0);
  const blues = out.slice(0, 3).map((l) => lum(l.color)).sort((a, b) => a - b);
  assert.ok(blues[1] - blues[0] > 60 && blues[2] - blues[1] > 60, `blues ${blues}`);
  assert.ok(LOOKALIKE_DIST > 0);
});

// ---- Lenders and insurers ----

// An energy pool with an enabler lender in it (RECLTD's shape: a big profit on its interest income).
const rec = co("RECLTD", "Finance", [50000, 56000], [14000, 16000], 110000, { kind: "lender", roce: 9.5, pb: 1.6, roe: 21, roa: 2.6, gnpa: 1.4, nnpa: 0.4 });
const gen = co("GENCO", "Finance", [10000, 11000], [500, 550], 20000, { roce: 12, pb: 2.0, roe: 14 });

test("a lender's margin and ROCE are not numbers: the layer's margin and ROCE are its operating companies' (Review Focus 4)", () => {
  assert.equal(companyValue(rec, "margin"), null);
  assert.equal(companyValue(rec, "roce"), null);
  assert.equal(groupValue([rec, gen], "margin"), 550 / 11000);
  assert.equal(groupValue([rec, gen], "roce"), 12);
  assert.equal(groupValue([rec], "margin"), null);
  // Pools still add up: its revenue, profit and market cap are real.
  assert.equal(groupValue([rec, gen], "np"), 16000 + 550);
  const life = co("HDFCLIFE", "Insurers", [1, 2], [1, 1], 1, { kind: "insurer", roce: 30 });
  assert.equal(companyValue(life, "margin"), null);
  assert.equal(companyValue(life, "roce"), null);
});

test("lender and insurer metrics: the company's own figure, the layer's median", () => {
  const rec2 = { ...rec, ticker: "PFC", roe: 19, nnpa: 0.8 };
  assert.equal(companyValue(rec, "nnpa"), 0.4);
  assert.equal(groupValue([rec, rec2, gen], "nnpa"), (0.4 + 0.8) / 2);
  assert.equal(groupValue([rec, rec2, gen], "roe"), 19);
  assert.equal(groupValue([rec, gen], "pb"), 1.8);
  assert.equal(companyValue(gen, "gnpa"), null);
  const life = co("HDFCLIFE", "Insurers", [1, 2], [1, 1], 1, { kind: "insurer", vnb: 26, combined: null, solvency: 1.9, insurerFresh: "stale" });
  // A stale quarter is still shown here (the panel marks it); only the Insurer value screen needs fresh figures.
  assert.equal(companyValue(life, "vnb"), 26);
  assert.equal(companyValue(life, "solvency"), 1.9);
  assert.equal(companyValue(life, "combined"), null);
  for (const id of ["pb", "roe", "roa", "gnpa", "nnpa", "vnb", "combined", "solvency"] as const) assert.equal(poolMetric(id).kind, "rate", id);
});

test("poolMetricsFor: the standard metrics, plus the lender set or the insurer set when the pools hold one", () => {
  const ids = (p: IndustryPools) => poolMetricsFor(p).map((m) => m.id);
  const std = POOL_METRICS.map((m) => m.id);
  assert.deepEqual(ids(pools), std);
  assert.deepEqual(ids({ ...pools, companies: [...pools.companies, rec] }), [...std, "pb", "roe", "roa", "gnpa", "nnpa"]);
  const ins = co("ICICIGI", "Insurers", [1, 2], [1, 1], 1, { kind: "insurer" });
  assert.deepEqual(ids({ ...pools, companies: [...pools.companies, ins] }), [...std, "pb", "roe", "vnb", "combined", "solvency"]);
  // Both: pb and roe once.
  assert.deepEqual(ids({ ...pools, companies: [rec, ins] }), [...std, "pb", "roe", "roa", "gnpa", "nnpa", "vnb", "combined", "solvency"]);
});

test("lender metrics apply only to lenders, insurer metrics only to insurers; P/B and ROE to every company", () => {
  for (const id of ["roa", "gnpa", "nnpa"] as const) assert.equal(metricKind(id), "lender", id);
  for (const id of ["vnb", "combined", "solvency"] as const) assert.equal(metricKind(id), "insurer", id);
  for (const id of ["rev", "np", "pb", "roe", "margin"] as const) assert.equal(metricKind(id), null, id);
  assert.equal(metricApplies(rec, "nnpa"), true);
  assert.equal(metricApplies(gen, "nnpa"), false);
  assert.equal(metricApplies(gen, "pb"), true);
  assert.equal(metricApplies(rec, "vnb"), false);
  // A stray figure on a non-lender is not read as one.
  assert.equal(companyValue({ ...gen, nnpa: 0.3 }, "nnpa"), null);
  assert.equal(groupValue([{ ...gen, nnpa: 0.3 }, rec], "nnpa"), 0.4);
});

test("figuresPending: a lender metric with no lender holding the figure reads as not yet added", () => {
  const bare = { ...rec, roa: null, gnpa: null, nnpa: null };
  assert.equal(figuresPending([bare, gen], "roa"), "lender");
  assert.equal(figuresPending([rec, gen], "roa"), null, "one lender has it");
  assert.equal(figuresPending([gen], "roa"), null, "no lender at all: not offered, not pending");
  assert.equal(figuresPending([bare, gen], "pb"), null, "P/B is every company's");
  const life = co("HDFCLIFE", "Insurers", [1, 2], [1, 1], 1, { kind: "insurer" });
  assert.equal(figuresPending([life, gen], "vnb"), "insurer");
});

test("the margin headline leaves out a layer that is mostly lenders or insurers, and names it", () => {
  // RECLTD dominates Finance: its profit-to-income would top the ranking as a "margin". (Scaled down
  // so the other layers still hold most of the revenue: see the next-but-one test for when they don't.)
  const small = { ...rec, rev: [900, 1000] as [number, number], np: [250, 300] as [number, number] };
  const smallGen = { ...gen, rev: [1800, 2000] as [number, number], np: [90, 100] as [number, number] };
  const p: IndustryPools = { ...pools, layers: [...pools.layers, { name: "Finance", color: "#123456" }], companies: [...pools.companies, small, smallGen] };
  const t = poolTakeaway(layerPools(p, none))!;
  assert.ok([t.more, t.less].every((r) => r.layer !== "Finance"));
  assert.deepEqual(t.financial, ["Finance"]);
  // A layer of lenders only: no margin claim at all.
  const lendersOnly: IndustryPools = { ...pools, layers: [{ name: "Finance", color: "#123456" }, { name: "Housing", color: "#654321" }], companies: [rec, { ...rec, ticker: "HUDCO", layer: "Housing" }] };
  assert.equal(poolTakeaway(layerPools(lendersOnly, none)), null);
  // Without lenders nothing is named.
  assert.deepEqual(poolTakeaway(layerPools(pools, none))!.financial, []);
});

test("VNB margin is a life insurer's figure, a combined ratio a general or health insurer's: not applicable to the other kind", () => {
  const life = co("HDFCLIFE", "Life", [1, 2], [1, 1], 1, { kind: "insurer", vnb: 25, combined: null, solvency: 1.8 });
  const general = co("ICICIGI", "General", [1, 2], [1, 1], 1, { kind: "insurer", vnb: null, combined: 102, solvency: 2.6 });
  assert.equal(metricApplies(life, "vnb"), true);
  assert.equal(metricApplies(general, "vnb"), false);
  assert.equal(metricApplies(life, "combined"), false);
  assert.equal(metricApplies(general, "combined"), true);
  for (const c of [life, general]) assert.equal(metricApplies(c, "solvency"), true);
  // A general insurer without a VNB margin is not "pending": it has none to add.
  assert.equal(figuresPending([general, life], "vnb"), null);
  assert.equal(figuresPending([{ ...life, vnb: null }, general], "vnb"), "insurer");
  assert.deepEqual(
    (["vnb", "combined", "solvency", "nnpa", "pb"] as const).map(metricAppliesTo),
    ["life insurers", "general and health insurers", "insurers", "lenders", null],
  );
});

test("bad-loan ratios and the combined ratio rank lowest first", () => {
  assert.deepEqual([...LOWER_IS_BETTER].sort(), ["combined", "gnpa", "nnpa"]);
});

test("no margin headline when lender and insurer layers leave under half the revenue ranked", () => {
  // Finance (lenders) holds most of the revenue: the two small layers left would be crowned on trivia.
  const big = { ...rec, rev: [500000, 560000] as [number, number] };
  const p: IndustryPools = { ...pools, layers: [...pools.layers, { name: "Finance", color: "#123456" }], companies: [...pools.companies, big] };
  const layers = layerPools(p, none);
  const fin = layers.findIndex((l) => l.name === "Finance");
  assert.ok(layerShares(layers, "rev")[fin].share! > 1 - RANKED_MIN_REVENUE);
  assert.equal(poolTakeaway(layers), null);
});

test("one low-exposure giant that would be most of the pool says so before and after it is added", () => {
  // Reliance's ₹9L Cr against a ₹1L Cr solar-module pool.
  assert.equal(swampLine(900_000, 100_000, false), "Would be 90% of the revenue pool");
  // Once added, its share of the pool that now includes it.
  assert.equal(swampLine(900_000, 1_000_000, true), "Now 90% of the revenue pool");
  // Half or less: no line.
  assert.equal(swampLine(100_000, 100_000, false), null);
  assert.equal(swampLine(null, 100_000, false), null);
});
