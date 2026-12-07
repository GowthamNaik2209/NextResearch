import { test } from "node:test";
import assert from "node:assert/strict";
import { earningsYield, growthOver, growthYears, lastIndex, marginAt, marginAverage, payoutRatio, priceToSales, profitYears, sharpeOf } from "./derived";

const near = (a: number | null, b: number) => assert.ok(a != null && Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

// FY22..FY26
const rev = [100, 110, 99, 120, 150];
const np = [10, -5, 9, 12, 15];

test("lastIndex: the latest year with a revenue figure", () => {
  assert.equal(lastIndex(rev), 4);
  assert.equal(lastIndex([100, 120, null]), 1);
  assert.equal(lastIndex([]), -1);
});

test("growthOver: yearly rate over n years back from the latest, both ends positive", () => {
  near(growthOver(rev, 4, 4), ((150 / 100) ** (1 / 4) - 1) * 100);
  near(growthOver(rev, 4, 1), 25);
  assert.equal(growthOver(rev, 2, 4), null); // not 4 years back
  assert.equal(growthOver(np, 1, 1), null); // a loss at one end
});

test("growthYears: years revenue grew out of the last 4; needs all 5 years", () => {
  assert.equal(growthYears(rev, 4), 3); // 110>100, 99<110, 120>99, 150>120
  assert.equal(growthYears([100, 110, null, 130, 140], 4), null);
  assert.equal(growthYears(rev, 3), null);
});

test("profitYears: years with a profit out of the last 5; needs all 5 years", () => {
  assert.equal(profitYears(np, 4), 4);
  assert.equal(profitYears([1, 2, 3, null, 5], 4), null);
});

test("margins: one year, the change and the 3-year average", () => {
  near(marginAt(rev, np, 4), 10);
  near(marginAt(rev, np, 3), 10);
  assert.equal(marginAt([0], [1], 0), null);
  near(marginAverage(rev, np, 4, 3), (9 / 99 * 100 + 10 + 10) / 3);
  assert.equal(marginAverage(rev, np, 1, 3), null);
});

test("valuation: price to sales, earnings yield and payout", () => {
  near(priceToSales(3000, 150), 20);
  assert.equal(priceToSales(3000, 0), null);
  assert.equal(priceToSales(null, 150), null);
  near(earningsYield(20), 5);
  assert.equal(earningsYield(null), null);
  assert.equal(earningsYield(-4), null);
  near(payoutRatio(2, 20), 40);
  assert.equal(payoutRatio(null, 20), null);
  assert.equal(payoutRatio(2, null), null);
});

test("sharpeOf: return above the repo rate over volatility; blank without either", () => {
  assert.equal(sharpeOf(25.5, 20, 5.5), 1);
  assert.equal(sharpeOf(null, 20, 5.5), null);
  assert.equal(sharpeOf(10, 0, 5.5), null);
});
