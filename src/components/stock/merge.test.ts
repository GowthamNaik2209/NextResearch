import assert from "node:assert/strict";
import { test } from "node:test";
import type { SupplierFinancials } from "@/lib/sector-content";
import { croreFromLabel, fmtPrice, fmtSigned, isReit, mergeStats, rangePlace, revenueSeries, withLiveQuote } from "./merge";
import type { StockApi } from "./types";

const seed: SupplierFinancials = {
  ticker: "TEST",
  rev: [100, 120, 140, 160, 180],
  price: "Rs 1,000",
  mcap: "Rs 5,000 Cr",
  kpi: [30, 200, 0.5, 15, 12, 1],
  cagr: [5, 10, 15],
  range: [800, 1200],
  asOf: "20 Oct 2026",
};
// The site's copy of the row once the price store's figures are laid over it (financials/price-overlay.ts).
const stored: SupplierFinancials = { ...seed, close: 950, closeDay: "2026-12-08", priceRet: { "1D": -1.25, "1Y": 5 }, pricesAsOf: "2026-12-08" };

test("mergeStats: without a live quote the price is the last stored close, never Screener's price", () => {
  const s = mergeStats(stored, null);
  assert.equal(s.price, 950);
  assert.equal(s.close, 950);
  assert.equal(s.closeDay, "2026-12-08");
  assert.equal(s.close1d, -1.25);
  assert.equal(s.pricesAsOf, "2026-12-08");
  assert.equal(s.snapshotPrice, 1000, "Screener's price stays only as the valuation basis");
  assert.equal(s.marketCapCr, 5000);
  assert.equal(s.pe, 30);
  assert.equal(s.roce, 15);
  assert.equal(s.cagr3y, 10);
  assert.equal(s.asOf, "20 Oct 2026");
  assert.equal(s.liveQuote, false);
});

test("before the first stored figures there is no close: the price is blank, not Screener's or a stale quote's", () => {
  const s = mergeStats(seed, null);
  assert.equal(s.price, null);
  assert.equal(s.close, null);
  assert.equal(s.closeDay, null);
  assert.equal(s.close1d, null);
  assert.equal(s.pricesAsOf, null);
  assert.equal(s.snapshotPrice, 1000);
  // A close of 0 (no trade) is no close either.
  assert.equal(mergeStats({ ...stored, close: 0 }, null).close, null);
});

test("live data changes only the price: market cap, P/E, ratios and CAGR stay the snapshot", () => {
  const api = {
    ticker: "TEST",
    quote: { price: 1100, prevClose: 1090, change: 10, changePct: 0.9, currency: "INR", asOf: new Date().toISOString(), delayedMin: 15, symbol: "TEST.NS", exchange: "NSE" },
    news: [],
    newsLive: true,
    footprint: null,
    fundamentals: {
      source: "screener",
      basis: "consolidated",
      companyId: "1",
      classification: {},
      kpi: { price: 1099, marketCap: "Rs 6,000 Cr", pe: 25, bookValue: 210, divYield: 0.7, roce: 18, roe: 14, faceValue: 2, low52w: 700, high52w: 1300 },
      industry: null,
      growth: [{ title: "Stock Price CAGR", rows: [{ period: "3 Years", value: "22%" }] }],
      shareholding: null,
      annual: { years: ["Mar 2025", "Mar 2026"], series: [{ label: "Sales", values: [999, 999] }] },
      fetchedAt: "",
    },
  } as StockApi;
  const s = mergeStats(stored, api);
  assert.equal(s.price, 1100, "the live quote sets the price tag");
  assert.equal(s.liveQuote, true);
  assert.equal(s.snapshotPrice, 1000);
  assert.equal(s.close, 950, "the last stored close is not replaced by the live price");
  assert.equal(s.closeDay, "2026-12-08");
  assert.equal(s.marketCapCr, 5000, "market cap is the snapshot, not Screener's live figure");
  assert.equal(s.pe, 30);
  assert.equal(s.roce, 15);
  assert.equal(s.bookValue, 200);
  assert.deepEqual([s.low52w, s.high52w], [800, 1200]);
  assert.equal(s.cagr3y, 10);
  assert.deepEqual(revenueSeries(seed).map((p) => p.revenue), [100, 120, 140, 160, 180], "revenue is the snapshot's");
});

test("formatters: market-cap label parsing, fixed price decimals, typographic minus", () => {
  assert.equal(croreFromLabel("Rs 1,74,575 Cr"), 174575);
  assert.equal(croreFromLabel(null), null);
  assert.equal(fmtPrice(154), "₹154.00");
  assert.equal(fmtPrice(11594.5), "₹11,595");
  assert.equal(fmtSigned(-4.04), "−4.0%");
});

test("revenueSeries uses the seed's FY22-FY26 series when there is no live annual P&L", () => {
  const r = revenueSeries(seed);
  assert.deepEqual(r.map((p) => p.label), ["FY22", "FY23", "FY24", "FY25", "FY26"]);
  assert.equal(r.at(-1)?.revenue, 180);
});

const DAY = 86_400_000;
const istDate = (ms: number) => new Date(ms + 5.5 * 3_600_000).toISOString().slice(0, 10);
const quoteAt = (asOf: string, price = 464) => ({ price, prevClose: 440, change: 24, changePct: 5.4, currency: "INR", asOf, delayedMin: 15, symbol: "TEST.NS", exchange: "NSE" as const });

test("withLiveQuote closes the series on the live price so chart and header agree", () => {
  const now = Date.now();
  const pts = [{ t: istDate(now - 3 * DAY), c: 400 }, { t: istDate(now - 2 * DAY), c: 429 }];
  // later day than the last bar: appended
  assert.deepEqual(withLiveQuote(pts, quoteAt(new Date(now).toISOString())).at(-1), { t: istDate(now), c: 464 });
  // same IST day as the last bar: that bar's close is replaced, not duplicated
  const same = withLiveQuote(pts, quoteAt(new Date(now - 2 * DAY).toISOString()));
  assert.equal(same.length, 2);
  assert.equal(same.at(-1)!.c, 464);
  // a quote older than the history, a stale (frozen-symbol) quote, or no quote: untouched
  assert.equal(withLiveQuote(pts, quoteAt(new Date(now - 4 * DAY).toISOString())), pts);
  assert.equal(withLiveQuote(pts, quoteAt("2024-07-23T20:00:00.000Z")), pts);
  assert.equal(withLiveQuote(pts, null), pts);
});

test("a stale quote (e.g. Yahoo's frozen REIT symbol) is never presented as live", () => {
  const api = { ticker: "TEST", quote: quoteAt("2024-07-23T20:00:00.000Z", 369.92), fundamentals: null, news: [], newsLive: false, footprint: null } as StockApi;
  const s = mergeStats(stored, api);
  assert.equal(s.liveQuote, false);
  assert.equal(s.price, 950, "falls back to the last stored close");
  assert.equal(mergeStats(seed, api).price, null, "and to nothing before the first stored figures");
});

test("rangePlace: the last close in the 52-week range, and how far below the high", () => {
  const r = rangePlace(950, 800, 1200)!;
  assert.equal(r.pos, 150 / 400);
  assert.ok(Math.abs(r.belowHigh - (1 - 950 / 1200) * 100) < 1e-9);
  assert.deepEqual(rangePlace(1200, 800, 1200), { pos: 1, belowHigh: 0 });
  // A close outside the range (a range a day older, a corporate action) sits at its end.
  assert.equal(rangePlace(1300, 800, 1200)!.pos, 1);
  assert.equal(rangePlace(1300, 800, 1200)!.belowHigh, 0);
  assert.equal(rangePlace(700, 800, 1200)!.pos, 0);
  // A flat range: the middle.
  assert.equal(rangePlace(800, 800, 800)!.pos, 0.5);
  // Any figure missing: nothing, so no live price is ever set against the stored range.
  assert.equal(rangePlace(null, 800, 1200), null);
  assert.equal(rangePlace(950, null, 1200), null);
  assert.equal(rangePlace(950, 800, null), null);
  assert.equal(rangePlace(950, 1200, 800), null);
});

test("REITs are recognised by ticker or by Screener's industry", () => {
  assert.equal(isReit("EMBASSY"), true);
  assert.equal(isReit("VOLTAS"), false);
  const api = { fundamentals: { classification: { industry: "Real Estate Investment Trusts (REITs)" } } } as StockApi;
  assert.equal(isReit("NEWREIT", api), true);
});
