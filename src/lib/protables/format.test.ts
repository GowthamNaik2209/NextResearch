import { test } from "node:test";
import assert from "node:assert/strict";
import { PRO_METRIC_BY_ID, type ProMetric } from "./catalogue";
import { formatCell } from "./format";

const M = (id: string): ProMetric => {
  const m = PRO_METRIC_BY_ID.get(id);
  if (!m) throw new Error(`no metric ${id}`);
  return m;
};

test("signedPct: a plus or a typographic minus, toned by sign", () => {
  assert.deepEqual(formatCell(M("ret1y"), 12.34), { text: "+12.3%", tone: "up" });
  assert.deepEqual(formatCell(M("ret1y"), -4.06), { text: "−4.1%", tone: "down" });
  assert.deepEqual(formatCell(M("ret1y"), 0), { text: "0.0%", tone: null });
  // The tone follows the rounded figure: a tiny loss reads 0.0%, not red.
  assert.deepEqual(formatCell(M("ret1y"), -0.04), { text: "0.0%", tone: null });
});

test("crore: the site's short crore (lakh crore from 1,00,000)", () => {
  assert.deepEqual(formatCell(M("mcap"), 104_000), { text: "₹1.04L Cr", tone: null });
  assert.deepEqual(formatCell(M("mcap"), 88_000), { text: "₹88,000 Cr", tone: null });
  assert.deepEqual(formatCell(M("netProfit"), -1_234), { text: "−₹1,234 Cr", tone: null });
});

test("percent, multiple, plain numbers and counts", () => {
  assert.equal(formatCell(M("roce"), 18.44).text, "18.4%");
  assert.equal(formatCell(M("divYield"), 1.234).text, "1.23%");
  assert.equal(formatCell(M("pe"), 34.56).text, "34.6x");
  assert.equal(formatCell(M("rsi14"), 61.27).text, "61.3");
  assert.equal(formatCell(M("beta"), 1.234).text, "1.23");
  assert.equal(formatCell(M("shareholders"), 1_234_567).text, "12,34,567");
});

test("ordinal: 87th, 1st, 22nd, 13th", () => {
  assert.deepEqual(formatCell(M("trendPct"), 87), { text: "87th", tone: null });
  assert.equal(formatCell(M("trendPct"), 1).text, "1st");
  assert.equal(formatCell(M("trendPct"), 22).text, "22nd");
  assert.equal(formatCell(M("trendPct"), 13).text, "13th");
});

test("yesNo and text", () => {
  // Supertrend up is a filter, so its tone comes from passing.
  assert.equal(formatCell(M("supertrendUp"), true).text, "Yes");
  assert.equal(formatCell(M("supertrendUp"), false).text, "No");
  assert.deepEqual(formatCell(M("layer"), "Towers & line EPC"), { text: "Towers & line EPC", tone: null });
});

test("null is a dash in a soft tone", () => {
  assert.deepEqual(formatCell(M("ret1y"), null), { text: "—", tone: "soft" });
  assert.deepEqual(formatCell(M("aboveSma200"), null), { text: "—", tone: "soft" });
  assert.deepEqual(formatCell(M("layer"), null), { text: "—", tone: "soft" });
});

test("a filter column is toned by whether the company passes, not by sign", () => {
  // Above SMA 200: +3.2% passes, −1.5% does not.
  assert.deepEqual(formatCell(M("aboveSma200"), 3.2), { text: "+3.2%", tone: "up" });
  assert.deepEqual(formatCell(M("aboveSma200"), -1.5), { text: "−1.5%", tone: "soft" });
  // Within 5% of 52W high: −3% is a pass even though it is negative.
  assert.deepEqual(formatCell(M("near52High"), -3), { text: "−3.0%", tone: "up" });
  // RSI below 30: 25 passes, 45 does not.
  assert.deepEqual(formatCell(M("rsiBelow30"), 25), { text: "25.0", tone: "up" });
  assert.deepEqual(formatCell(M("rsiBelow30"), 45), { text: "45.0", tone: "soft" });
  assert.deepEqual(formatCell(M("macdUp"), true), { text: "Yes", tone: "up" });
  assert.deepEqual(formatCell(M("macdUp"), false), { text: "No", tone: "soft" });
});
