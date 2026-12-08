import { test } from "node:test";
import assert from "node:assert/strict";
import { signedCroreShort, signedNum } from "./format";

test("signedNum: a typographic minus, and never a negative zero", () => {
  assert.equal(signedNum(-0.04, 1), "0.0");
  assert.equal(signedNum(-0.0), "0.0");
  assert.equal(signedNum(0.31, 1), "+0.3");
  assert.equal(signedNum(-1.26, 1), "−1.3");
  assert.equal(signedNum(null), "—");
});

test("signed short crore: grouping under a lakh crore, L Cr above, the sign before the rupee, no sign on zero", () => {
  assert.equal(signedCroreShort(6837.4), "+₹6,837 Cr");
  assert.equal(signedCroreShort(-2418.4), "−₹2,418 Cr");
  assert.equal(signedCroreShort(123456), "+₹1.23L Cr");
  assert.equal(signedCroreShort(-250000), "−₹2.50L Cr");
  assert.equal(signedCroreShort(0.2), "₹0 Cr");
  assert.equal(signedCroreShort(-0.2), "₹0 Cr");
  assert.equal(signedCroreShort(0), "₹0 Cr");
  assert.equal(signedCroreShort(Number.NaN), "—");
});
