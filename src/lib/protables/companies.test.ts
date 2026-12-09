import { before, test } from "node:test";
import assert from "node:assert/strict";
import { companyFinancials, getSector, parseCrore, type SupplierFinancials } from "@/lib/sector-content";
import { sectorCompanies } from "@/lib/sector-content/companies";
import { companyLinkKey, tickerForSupplier } from "@/lib/sector-content/core";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { MARGIN_MAX } from "@/lib/financials/key-ratios";
import { PRO_METRIC_BY_ID } from "./catalogue";
import { blankTrustFigures, figureWhy, fromRange52, peCell, proTableCompanies, roceCell, TRUST_NM, TRUST_NOT_MEANINGFUL } from "./companies";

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
    for (const id of ["rsi14", "promoters", "aboveSma50", "maxFall1y"]) assert.ok(!(id in r.values), id);
  }
});

test("returns 1D to 6M, YTD and the 52-week columns read the company table's price figures", () => {
  // The test table is Screener's raw one (no price figures laid over it), so they are set here on the
  // figures the sector's POWERGRID row reads and put back after.
  const f = sectorCompanies(getSector("transmission")!).find((c) => c.supplier.f?.ticker === "POWERGRID")!.supplier.f!;
  const saved = { priceRet: f.priceRet, close: f.close, range: f.range, pricesAsOf: f.pricesAsOf, price: f.price };
  try {
    Object.assign(f, {
      priceRet: { "1D": 1.25, "1W": -2, "1M": 3, "3M": null, "6M": 5, YTD: 6, "1Y": 7, "3Y": 8, "5Y": 9 },
      close: 270,
      range: [250, 300],
      pricesAsOf: "2026-12-08",
      // Screener's price, far from the close: never what the 52-week columns read.
      price: "999",
    });
    const v = row("POWERGRID").values, why = row("POWERGRID").why;
    assert.deepEqual([v.ret1d, v.ret1w, v.ret1m, v.ret6m, v.retYtd], [1.25, -2, 3, 5, 6]);
    assert.equal(v.ret3m, null);
    assert.equal(why.ret3m, "Not enough price history yet");
    assert.ok(Math.abs((v.fromHigh52 as number) - -10) < 1e-9, "270 against the 300 high");
    assert.ok(Math.abs((v.fromLow52 as number) - 8) < 1e-9, "270 against the 250 low");
    assert.equal(v.near52High, v.fromHigh52);
  } finally {
    Object.assign(f, saved);
  }
});

test("before the price figures' first run the returns and 52-week columns are blank, saying so", () => {
  const r = row("POWERGRID");
  if (sectorCompanies(getSector("transmission")!).find((c) => c.supplier.f?.ticker === "POWERGRID")?.supplier.f?.pricesAsOf) return; // the table already carries the figures
  for (const id of ["ret1d", "ret1w", "ret1m", "ret3m", "ret6m", "retYtd", "fromHigh52", "fromLow52", "near52High"]) {
    assert.equal(r.values[id], null, id);
    assert.equal(r.why[id], "Price figures not worked out yet", id);
  }
});

test("fromRange52: the close against the 52-week range, %; blank without a close or a range", () => {
  const near = (a: number | null, b: number) => assert.ok(a != null && Math.abs(a - b) < 1e-9, `${a} != ${b}`);
  const r = fromRange52({ close: 90, range: [60, 120] });
  near(r.high, -25);
  near(r.low, 50);
  assert.deepEqual(fromRange52({ close: null, range: [60, 120] }), { high: null, low: null });
  assert.deepEqual(fromRange52({ close: undefined, range: [60, 120] }), { high: null, low: null });
  assert.deepEqual(fromRange52({ close: 90, range: [null, null] }), { high: null, low: null });
  assert.deepEqual(fromRange52({ close: 90, range: undefined }), { high: null, low: null });
});

test("figureWhy: figures not worked out yet, no price history, or not enough of it", () => {
  assert.equal(figureWhy({}), "Price figures not worked out yet");
  assert.equal(figureWhy({ pricesAsOf: "2026-12-08", priceRet: null }), "No price history");
  assert.equal(figureWhy({ pricesAsOf: "2026-12-08", priceRet: { "1D": null } }), "Not enough price history yet");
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

// ---- Pure: the P/E, ROCE and trust rules on hand-made figures (no snapshot needed).

/** kpi is [pe, bookValue, divYield, roce, roe, faceValue]; np runs FY22..FY26. */
const fins = (kpi: (number | null)[], np: (number | null)[] = [10, 12, 14, 16, 18]) => ({ ticker: "TEST", kpi, np, rev: [100, 110, 120, 130, 140] }) as unknown as SupplierFinancials;

test("P/E at or below zero is a loss, not a multiple: null with its reason", () => {
  for (const pe of [-12.4, 0]) {
    assert.deepEqual(peCell(fins([pe, 50, 1, 18, 15, 1])), { v: null, why: "Loss in the latest year: no P/E" }, String(pe));
  }
  assert.equal(peCell(fins([24.5, 50, 1, 18, 15, 1])).v, 24.5);
  const none = peCell(fins([null, 50, 1, 18, 15, 1]));
  assert.equal(none.v, null);
  assert.ok(none.why, "no P/E still gives a reason");
});

test("ROCE only where it means something: a loss-maker or negative equity is null with a plain reason", () => {
  assert.equal(roceCell(fins([24.5, 50, 1, 18, 15, 1]), "operating").v, 18);
  const negEquity = roceCell(fins([24.5, -40, 1, 210, null, 1]), "operating");
  assert.deepEqual(negEquity, { v: null, why: "Negative equity: ROCE not meaningful" });
  const loss = roceCell(fins([-8, 50, 1, 95, 15, 1], [10, 12, 14, 16, -5]), "operating");
  assert.deepEqual(loss, { v: null, why: "Loss or no P/E: ROCE not meaningful" });
  assert.deepEqual(roceCell(fins([12, 50, 1, 18, 15, 1]), "lender"), { v: null, why: "Not meaningful for a lender" });
  assert.deepEqual(roceCell(fins([12, 50, 1, 18, 15, 1]), "insurer"), { v: null, why: "Not meaningful for an insurer" });
  const missing = roceCell(fins([24.5, 50, 1, null, 15, 1]), "operating");
  assert.equal(missing.v, null);
  assert.ok(missing.why);
});

test("a REIT or InvIT: the profit-based figures are blank with the trust reason, as the pop-up's n/m", () => {
  const values: Record<string, number | null> = { pe: 40, roe: 3, divYield: 2, netMargin: 20, profitGrowth: 5, profitGrowth3: 4, peg3: 10, mcap: 30_000 };
  const why: Record<string, string> = {};
  blankTrustFigures(values, why);
  for (const id of TRUST_NOT_MEANINGFUL) {
    assert.equal(values[id], null, id);
    assert.equal(why[id], TRUST_NM, id);
  }
  assert.equal(values.mcap, 30_000, "market cap stays");
});

test("covered trusts in the snapshot read the trust reason for P/E", () => {
  for (const r of proTableCompanies("transmission")!.filter((x) => x.values.kind === "Trust (REIT/InvIT)")) {
    assert.equal(r.values.pe, null, r.ticker);
    assert.equal(r.why.pe, TRUST_NM, r.ticker);
  }
});

test("each row lists its layers by the 3D map's zone ids, matching the sector's zones", () => {
  const sector = getSector("transmission")!;
  const r = row("GVT&D");
  const ids = Object.keys(r.zones ?? {});
  assert.ok(ids.length >= 2);
  for (const id of ids) {
    const zone = sector.zones.find((z) => z.id === id);
    assert.ok(zone, `zone ${id} exists`);
    assert.equal(r.zones![id].label, zone.label);
  }
  // Every listed company a zone names is in that zone's rows (what the map's Compare companies opens).
  for (const zone of sector.zones) {
    const listed = new Set(rows().filter((x) => x.zones?.[zone.id]).map((x) => x.ticker));
    for (const link of zone.suppliers) {
      const s = sector.suppliers[companyLinkKey(link)];
      const t = s?.listed ? tickerForSupplier(s) : null;
      if (t) assert.ok(listed.has(t), `${t} in ${zone.id}`);
    }
  }
});

test("a latest year flagged as a one-off still shows its growth and margin, marked with the note", () => {
  const all = proTableCompanies("nifty500")!;
  const flagged = all.filter((r) => r.flag && Object.keys(r.flag).length);
  assert.ok(flagged.length > 0, "some Nifty 500 company has a flagged year");
  for (const r of flagged) {
    for (const [id, note] of Object.entries(r.flag!)) {
      assert.ok(r.values[id] != null, `${r.ticker} ${id} is shown`);
      assert.ok(note.length > 0);
    }
    assert.equal(r.values.peg3, null, `${r.ticker}: no PEG on a flagged year`);
    assert.ok(r.why.peg3 === TRUST_NM || r.why.peg3?.includes(Object.values(r.flag!)[0]), `${r.ticker}: the blank PEG gives the note`);
    if (r.values.profitYears != null) assert.ok(r.flag!.profitYears, `${r.ticker}: profit years counts the flagged year, so it is marked`);
  }
  const plain = all.filter((r) => !r.flag);
  assert.ok(plain.every((r) => r.why.revGrowth !== "See note"));
});

test("worked-out figures match their formulas on the company table's own figures", () => {
  for (const r of rows()) {
    const f = companyFinancials(r.ticker)!;
    const rev = f.rev ?? [], np = f.np ?? [];
    let last = rev.length - 1;
    while (last >= 0 && rev[last] == null) last--;
    const near = (a: unknown, b: number, id: string) => assert.ok(typeof a === "number" && Math.abs(a - b) < 1e-6, `${r.ticker} ${id}: ${a} vs ${b}`);
    if (r.values.ps != null) near(r.values.ps, (r.values.mcap as number) / (rev[last] as number), "ps");
    if (r.values.earningsYield != null) near(r.values.earningsYield, 100 / (r.values.pe as number), "earningsYield");
    if (r.values.payout != null) near(r.values.payout, (r.values.divYield as number) * (r.values.pe as number), "payout");
    if (r.values.revGrowth4 != null) near(r.values.revGrowth4, (((rev[last] as number) / (rev[last - 4] as number)) ** 0.25 - 1) * 100, "revGrowth4");
    if (r.values.growthAccel != null) near(r.values.growthAccel, (r.values.revGrowth as number) - (r.values.revGrowth3 as number), "growthAccel");
    if (r.values.marginChange != null)
      near(r.values.marginChange, ((np[last] as number) / (rev[last] as number) - (np[last - 1] as number) / (rev[last - 1] as number)) * 100, "marginChange");
    if (r.values.growthYears != null) assert.ok(Number.isInteger(r.values.growthYears) && (r.values.growthYears as number) <= 4);
    if (r.values.profitYears != null) assert.ok(Number.isInteger(r.values.profitYears) && (r.values.profitYears as number) <= 5);
  }
  const filled = (id: string) => rows().filter((r) => r.values[id] != null).length;
  for (const id of ["ps", "revGrowth4", "growthYears", "margin3", "profitYears"]) assert.ok(filled(id) > rows().length / 2, `${id} is filled for most`);
});

test("the 3-year margin average is blank when any of its years has a margin beyond the limit Net margin blanks", () => {
  let checked = 0;
  for (const r of proTableCompanies("nifty500")!) {
    const f = companyFinancials(r.ticker)!;
    const rev = f.rev ?? [], np = f.np ?? [];
    let last = rev.length - 1;
    while (last >= 0 && rev[last] == null) last--;
    const wild = [0, 1, 2].some((b) => {
      const v = rev[last - b], p = np[last - b];
      return typeof v === "number" && v > 0 && typeof p === "number" && Math.abs((p / v) * 100) > MARGIN_MAX;
    });
    if (!wild) continue;
    checked++;
    assert.equal(r.values.margin3, null, `${r.ticker}: margin3 blank`);
  }
  assert.ok(checked > 0, "some Nifty 500 company has a year beyond the limit");
});

test("share of revenue adds up to 100% on the page; size rank 1 is the largest market cap", () => {
  const all = rows();
  const total = all.reduce((s, r) => s + ((r.values.revShare as number | null) ?? 0), 0);
  assert.ok(Math.abs(total - 100) < 1e-6, String(total));
  const top = all.find((r) => r.values.sizeRank === 1)!;
  assert.equal(top.values.mcap, Math.max(...all.map((r) => (r.values.mcap as number | null) ?? -1)));
});
