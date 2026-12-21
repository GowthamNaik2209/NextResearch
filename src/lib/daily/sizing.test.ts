import test from "node:test";
import assert from "node:assert/strict";
import { parseValueCr, sizeLine, sizeOf } from "./sizing";
import { dedupeFilings, filingHeadline, isRoundTrip } from "./clean";

test("values are read in ₹ crore", () => {
  assert.equal(parseValueCr("received orders aggregating to INR 4,397.69 Million from DRDO"), 439.769);
  assert.equal(parseValueCr("capital expenditure of Rs. 242.10 crore for a greenfield project"), 242.1);
  assert.equal(parseValueCr("buyback of up to 14,28,571 equity shares at Rs. 1,400 per share, totaling Rs. 200 crores"), 200);
  assert.equal(parseValueCr("LoI from HDFC Bank worth Rs. 159 crore"), 159);
  assert.equal(parseValueCr("a contract of Rs 50 lakh"), 0.5);
  assert.equal(parseValueCr("orders of Rs 100 crore and Rs 300 crore"), null);
  assert.equal(parseValueCr("has informed the Exchange about Resignation of Director"), null);
});

const BUYBACK = { type: "payouts" as const, subject: "General Updates", summary: "buyback ... at Rs. 1,400 per share, totaling Rs. 200 crores", valueCr: 200 };
const BUYBACK_CO = { revenueCr: 1405, netProfitCr: 148, mcapCr: 5269, close: 1104.6, fy: 2026 };
const CAPEX = { type: "orders" as const, subject: "Capacity addition", summary: "capital expenditure of Rs. 242.10 crore", valueCr: 242.1 };
const CAPEX_CO = { revenueCr: 14596, netProfitCr: 952, mcapCr: 35231, close: 2505.4, fy: 2026 };

test("sizes compare with the company's own figures", () => {
  assert.equal(sizeLine({ type: "orders", subject: "", summary: "", valueCr: 439.77 }, { revenueCr: 904, netProfitCr: 107, mcapCr: 16421, close: 441.75, fy: 2026 }), "49% of FY26 revenue");
  assert.equal(sizeLine(BUYBACK, BUYBACK_CO), "27% above the day's close · 3.8% of market value");
  assert.equal(sizeLine(CAPEX, CAPEX_CO), "25% of FY26 net profit");
  assert.equal(sizeLine({ type: "orders", subject: "Capacity addition", summary: "capex", valueCr: 50 }, { revenueCr: 953, netProfitCr: -52, mcapCr: 6121, close: 4146.9, fy: 2026 }), null);
  assert.equal(sizeLine({ type: "deals", subject: "Acquisition", summary: "acquisition of 99.20 percent of Gleneagles from promoter", valueCr: null }, { revenueCr: 9128, netProfitCr: 1064, mcapCr: 65791, close: 871, fy: 2026 }), "Value not stated · related-party deal");
});

test("currency markers need a word boundary", () => {
  assert.equal(parseValueCr("received orders 50 crore from X"), null);
  assert.equal(parseValueCr("received orders worth Rs 50 crore from X"), 50);
});

test("an unstated value is said so", () => {
  const co = { revenueCr: 100, netProfitCr: 10, mcapCr: 1000, close: 10, fy: 2026 };
  assert.equal(sizeLine({ type: "deals", subject: "Acquisition", summary: "acquisition of a subsidiary", valueCr: null }, co), "Value not stated");
  assert.equal(sizeLine({ type: "orders", subject: "", summary: "received an order", valueCr: null }, co), "Value not stated");
  assert.equal(sizeLine({ type: "management", subject: "", summary: "resignation", valueCr: null }, co), null);
  // Two different amounts leave no single value, but the filing does state them.
  const zen = "acquisition of majority stakes; Zen will invest up to Rs. 55.69 crore in Dashagriv and Rs. 13.77 crore in Traana";
  assert.equal(sizeLine({ type: "deals", subject: "Press Release", summary: zen, valueCr: null }, co), null);
});

test("sizeOf returns the structured fields", () => {
  const b = sizeOf(BUYBACK, BUYBACK_CO);
  assert.equal(b.sizeBasis, "marketCap");
  assert.ok(b.premiumPct !== null && Math.abs(b.premiumPct - 26.7) < 0.1);
  assert.ok(b.sizePct !== null && Math.abs(b.sizePct - 3.8) < 0.1);
  assert.equal(b.relatedParty, false);
  assert.equal(sizeOf(CAPEX, CAPEX_CO).sizeBasis, "netProfit");
  const g = sizeOf({ type: "deals", subject: "Acquisition", summary: "acquisition of 99.20 percent of Gleneagles from promoter", valueCr: null }, { revenueCr: 9128, netProfitCr: 1064, mcapCr: 65791, close: 871, fy: 2026 });
  assert.deepEqual(g, { sizePct: null, sizeBasis: null, premiumPct: null, relatedParty: true });
});

test("every number is finite or null", () => {
  const o = { type: "orders" as const, subject: "", summary: "", valueCr: 100 };
  for (const rev of [0, null]) {
    const r = sizeOf(o, { revenueCr: rev, netProfitCr: 0, mcapCr: 0, close: 0, fy: 2026 });
    assert.equal(r.sizePct, null);
    assert.equal(r.sizeBasis, null);
  }
  const b = sizeOf(BUYBACK, { ...BUYBACK_CO, mcapCr: 0, close: 0 });
  assert.equal(b.sizePct, null);
  assert.equal(b.premiumPct, null);
  assert.equal(sizeOf(CAPEX, { ...CAPEX_CO, netProfitCr: 0 }).sizePct, null);
});

test("repeats collapse and round trips are spotted", () => {
  const f = { ticker: "FORTIS", type: "deals", summary: "Fortis Healthcare Limited board approved the acquisition of approximately 99.20 percent" };
  assert.equal(dedupeFilings([f, { ...f }, { ...f, summary: f.summary + " of Gleneagles" }]).length, 1);
  const buy = { symbol: "TATAELXSI", clientName: "GRAVITON RESEARCH CAPITAL LLP", side: "BUY" as const, day: "2026-12-07" };
  assert.equal(isRoundTrip([buy, { ...buy, side: "SELL" }], buy), true);
  assert.equal(isRoundTrip([buy], buy), false);
});

test("a filing under a catch-all subject is headlined from its summary, not the bare subject", () => {
  const affle = { companyName: "Affle 3i", type: "deals", subject: "General Updates", sizeLine: "Value not stated",
    summary: "Affle 3i Limited provides an update on the acquisition of Perion Network Ltd by its wholly owned subsidiary. Perion received a competing proposal." };
  assert.equal(filingHeadline(affle), "Affle 3i provides an update on the acquisition of Perion Network Ltd by its wholly owned subsidiary");
  // "The Company" reads as the company's name; a summary that does not open with it gets the name in front.
  assert.equal(filingHeadline({ ...affle, subject: "Press Release", summary: "The Company has won a Rs. 50 crore order from NHAI. More follows." }), "Affle 3i has won a Rs. 50 crore order from NHAI");
  assert.equal(filingHeadline({ ...affle, subject: "Updates", summary: "Board approved a new plant at Pune Pvt. Ltd. premises. Next." }), "Affle 3i: Board approved a new plant at Pune Pvt. Ltd. premises");
  // "Value not stated" is for the filings desk, never a headline; a real size stays.
  assert.equal(filingHeadline({ ...affle, subject: "Acquisition", summary: "" }), "Affle 3i: Acquisition");
  assert.equal(filingHeadline({ companyName: "Alpha Tech", type: "orders", subject: "Bagging/Receiving of orders/contracts", summary: "x", sizeLine: "10% of FY26 revenue" }), "Alpha Tech: Bagging/Receiving of orders/contracts (10% of FY26 revenue)");
  assert.equal(filingHeadline({ companyName: "Alpha Tech", type: "deals", subject: "Acquisition", summary: "x", sizeLine: "Value not stated · related-party deal" }), "Alpha Tech: Acquisition (related-party deal)");
  // Results keep their fixed wording.
  assert.equal(filingHeadline({ companyName: "Alpha Tech", type: "results", subject: "General Updates", summary: "Alpha Tech Limited submitted results.", sizeLine: null }), "Alpha Tech: quarterly results filed");
});
