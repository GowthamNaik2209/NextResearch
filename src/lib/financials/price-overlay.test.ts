import { test } from "node:test";
import assert from "node:assert/strict";
import type { SupplierFinancials } from "@/lib/sector-content";
import type { StoredFigures } from "@/lib/prices/figures-read";
import { withPriceFigures } from "./price-overlay";
import { keyRatios } from "./key-ratios";

const ret = (y1: number | null, y3: number | null = null, y5: number | null = null) => ({ "1D": 1, "1W": 2, "1M": 3, "3M": 4, "6M": 5, YTD: 6, "1Y": y1, "3Y": y3, "5Y": y5 });
const fig = (close: number, y1: number | null, extra: Partial<StoredFigures> = {}): StoredFigures => ({ close, closeDay: "2026-12-08", ret: ret(y1, 30, 20), low52: 80, high52: 150, ...extra });

const screener = (ticker: string, cagr: number[]): SupplierFinancials => ({ ticker, price: "Rs 999", mcap: "Rs 1,000 Cr", cagr, range: [1, 2], kpi: [20, 100, 1, 15, 14, 10] });

test("no finished day yet: the table is returned as it was (Screener's figures)", () => {
  const t = { A: screener("A", [10, 5, 3]) };
  assert.equal(withPriceFigures(t, null), t);
});

test("returns and 52-week range from the store replace Screener's; fundamentals and valuation untouched", () => {
  const t = { A: screener("A", [10, 5, 3]) };
  const out = withPriceFigures(t, { day: "2026-12-08", byKey: new Map([["A", fig(120, 40)]]) });
  assert.deepEqual(out.A.cagr, [40, 30, 20]);
  assert.deepEqual(out.A.range, [80, 150]);
  assert.equal(out.A.close, 120);
  assert.equal(out.A.closeDay, "2026-12-08");
  assert.equal(out.A.pricesAsOf, "2026-12-08");
  assert.equal(out.A.priceRet?.["1D"], 1);
  // Screener's own price, market cap and ratios stay.
  assert.equal(out.A.price, "Rs 999");
  assert.equal(out.A.mcap, "Rs 1,000 Cr");
  assert.deepEqual(out.A.kpi, [20, 100, 1, 15, 14, 10]);
  // The input is not changed (it is a cached object).
  assert.deepEqual(t.A.cagr, [10, 5, 3]);
});

test("a company the store has no figures for shows them blank, not Screener's", () => {
  const out = withPriceFigures({ B: screener("B", [10, 5, 3]) }, { day: "2026-12-08", byKey: new Map() });
  assert.deepEqual(out.B.cagr, [null, null, null]);
  assert.deepEqual(out.B.range, [null, null]);
  assert.equal(out.B.close, null);
  assert.equal(out.B.trend, null);
});

test("trend is ranked over the store's 1Y returns", () => {
  const t = { A: screener("A", [90, 0, 0]), B: screener("B", [10, 0, 0]), C: screener("C", [50, 0, 0]) };
  const byKey = new Map([["A", fig(1, 5)], ["B", fig(1, 60)], ["C", fig(1, 30)]]);
  const out = withPriceFigures(t, { day: "2026-12-08", byKey });
  // Screener would rank A first; the store ranks B first.
  assert.ok(out.B.trend! > out.C.trend! && out.C.trend! > out.A.trend!);
});

test("1Y vs Nifty: both 1Y returns from the store, to the same day", () => {
  const byKey = new Map([["A", fig(120, 40)], ["^NSEI", fig(24000, 12)]]);
  const out = withPriceFigures({ A: screener("A", [10, 5, 3]) }, { day: "2026-12-08", byKey });
  const k = keyRatios(out.A);
  assert.equal(k.nifty1y, 12);
  assert.equal(k.vsNifty, 28);
  assert.equal(k.vsNiftyNote, null);
});
