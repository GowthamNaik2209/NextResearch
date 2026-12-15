import { test } from "node:test";
import assert from "node:assert/strict";
import { groupDeals, readableName, sectorSeries, stakeTrend, timeline } from "./shape";
import { nsdlSectorFor } from "./nsdl-sector";
import type { DealView } from "@/lib/flows/query";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const q = (quarter: string, fii: number | null, dii: number | null = 10, promoters: number | null = 50) => ({ quarter: d(quarter), fii, dii, promoters });

test("stakeTrend: quarter ends only, oldest first, change vs the quarter before", () => {
  const t = stakeTrend([q("2026-09-30", 9.84, 13.6, 16.34), q("2026-10-31", 99), q("2026-06-30", 5.19, 9.14, 16.41), q("2026-03-31", 4.17, 5.56, 16.57)]);
  assert.ok(t);
  assert.deepEqual(t.quarters.map((x) => x.quarter), ["2026-03-31", "2026-06-30", "2026-09-30"]);
  assert.equal(t.latest.fii, 9.84);
  assert.equal(t.change.fii, 4.65);
  assert.equal(t.change.promoters, -0.07);
});

test("stakeTrend: signed streaks; a flat quarter ends one", () => {
  const t = stakeTrend([q("2025-12-31", 4, 10), q("2026-03-31", 5, 9), q("2026-06-30", 6, 9), q("2026-09-30", 7, 8)]);
  assert.equal(t!.streak.fii, 3);
  assert.equal(t!.streak.dii, -1);
  assert.equal(t!.streak.promoters, 0);
});

test("stakeTrend: an unchanged holding is 0, not -0", () => {
  const t = stakeTrend([q("2026-06-30", 1.03, 10, 75), q("2026-09-30", 1.03, 10.004, 75)]);
  assert.ok(Object.is(t!.change.promoters, 0));
  assert.ok(Object.is(t!.change.dii, 0));
});

test("stakeTrend: keeps at most 8 quarters, null with none", () => {
  const rows = ["2024-06-30", "2024-09-30", "2024-12-31", "2025-03-31", "2025-06-30", "2025-09-30", "2025-12-31", "2026-03-31", "2026-06-30", "2026-09-30"].map((s, i) => q(s, i));
  assert.equal(stakeTrend(rows)!.quarters.length, 8);
  assert.equal(stakeTrend([]), null);
});

const deal = (day: string, client: string, party: "FII" | "DII", side: "BUY" | "SELL", quantity: number, price: number, kind: "BULK" | "BLOCK" = "BLOCK"): DealView => ({
  day: d(day), kind, ticker: "MEESHO", client, party, side, quantity, price, valueCr: (quantity * price) / 1e7,
});

test("groupDeals: one line per day, side and party, value-weighted price, newest first", () => {
  const g = groupDeals([
    deal("2026-12-10", "WILLIAM BLAIR EMERGING MARKETS GROWTH FUND", "FII", "BUY", 1_100_458, 266.51),
    deal("2026-12-10", "SOCIETE GENERALE - ODI", "FII", "BUY", 13_473_959, 266.51),
    deal("2026-10-21", "SVF INDIA HOLDINGS", "FII", "SELL", 10_000_000, 200, "BULK"),
    deal("2026-12-10", "HDFC MUTUAL FUND", "DII", "SELL", 1_000_000, 266),
  ]);
  assert.equal(g.length, 3);
  assert.equal(g[0].day, "2026-12-10");
  const fiiBuy = g.find((x) => x.party === "FII" && x.side === "BUY")!;
  assert.equal(fiiBuy.names.length, 2);
  assert.equal(fiiBuy.price, 266.51);
  assert.equal(Math.round(fiiBuy.valueCr), 388);
  assert.equal(g.at(-1)!.block, false);
});

test("timeline: newest first, 90-day window, 'other' filings left out, order value in the text", () => {
  const now = d("2026-12-15");
  const items = timeline({
    now,
    filings: [
      { type: "management", subject: "Change in Management", summary: "Meesho Limited appointed a new CHRO. More detail follows here.", url: "https://x/1", filedAt: d("2026-12-10"), valueCr: null },
      { type: "orders", subject: "Bagging/Receiving of orders/contracts", summary: "Won an order from a state utility.", url: "https://x/2", filedAt: d("2026-11-02"), valueCr: 420 },
      { type: "other", subject: "Trading Window", summary: "Closed.", url: "https://x/3", filedAt: d("2026-12-01"), valueCr: null },
      { type: "results", subject: "Financial Results", summary: "Q1.", url: "https://x/4", filedAt: d("2026-08-01"), valueCr: null },
    ],
    deals: groupDeals([deal("2026-12-10", "SOCIETE GENERALE - ODI", "FII", "BUY", 13_473_959, 266.51)]),
    stake: stakeTrend([q("2026-06-30", 5.19, 9.14, 16.41), q("2026-09-30", 9.84, 13.6, 16.34)]),
  });
  assert.deepEqual(items.map((i) => i.kind), ["deal", "management", "orders", "stake"]);
  assert.equal(items[1].text, "Meesho Limited appointed a new CHRO.");
  assert.match(items[2].text, /₹420\u00a0cr/);
  assert.match(items[3].text, /FIIs raised their stake to 9\.84% \(\+4\.65 pts\) and DIIs raised theirs to 13\.60%/);
  assert.equal(items[0].tone, "up");
});

test("timeline: a title or initial inside the first sentence doesn't end it", () => {
  const [it] = timeline({
    now: d("2026-12-15"),
    filings: [{ type: "management", subject: "Change in Management", summary: "Meesho Limited appointed Mr. Sidharth A. Kumar as CHRO with effect from December 10, 2026. The Board approved it.", url: "u", filedAt: d("2026-12-10"), valueCr: null }],
    deals: [],
    stake: null,
  });
  assert.equal(it.text, "Meesho Limited appointed Mr. Sidharth A. Kumar as CHRO with effect from December 10, 2026.");
});

test("timeline: nothing stored gives an empty list", () => {
  assert.deepEqual(timeline({ now: d("2026-12-15"), filings: [], deals: [], stake: null }), []);
});

test("sectorSeries: the last n fortnights, oldest first, short labels", () => {
  const rows = ["2026-10-15", "2026-10-31", "2026-11-15", "2026-11-30", "2026-12-15"].map((s, i) => ({ periodEnd: d(s), netEquityCr: i * 100 }));
  const s = sectorSeries(rows, 3);
  assert.deepEqual(s.map((x) => x.label.replace(/[\u2060]/g, "").replace(/\u00a0/g, " ")), ["1–15 Nov", "16–30 Nov", "1–15 Dec"]);
  assert.equal(s[2].netCr, 400);
});

test("nsdlSectorFor: the company's own NSE sector, never a guess", () => {
  assert.equal(nsdlSectorFor({ sectorCode: "IN0202" }), "Consumer Durables"); // Asian Paints
  assert.equal(nsdlSectorFor({ sectorCode: "IN0301" }), "Oil, Gas & Consumable Fuels"); // Reliance
  assert.equal(nsdlSectorFor({ sector: "Healthcare" }), "Healthcare");
  assert.equal(nsdlSectorFor({ sector: "Pharmaceuticals" }), null);
  assert.equal(nsdlSectorFor({ sectorCode: "IN9999" }), null);
  assert.equal(nsdlSectorFor(null), null);
});

test("readableName: one spelling for a fund the exchange writes two ways", () => {
  assert.equal(readableName("SVF II MEERKAT (DE) LLC"), readableName("SVF II MEERKAT DE LLC"));
});
