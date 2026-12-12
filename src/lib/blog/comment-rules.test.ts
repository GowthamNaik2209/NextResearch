import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanComment, looksLikeTip } from "./comment-rules";

test("cleanComment trims and bounds", () => {
  assert.equal(cleanComment("  hi  "), "hi");
  assert.equal(cleanComment("   "), null);
  assert.equal(cleanComment("a".repeat(1001)), null);
  assert.equal(cleanComment("a".repeat(1000))?.length, 1000);
  assert.equal(cleanComment(42), null);
  assert.equal(cleanComment("a\r\n\n\n\n\nb"), "a\n\nb");
});

test("looksLikeTip holds tip talk", () => {
  for (const s of ["Buy now", "target 500", "SL 420", "stop loss at 300", "₹450 target", "Rs 1200 is coming",
    "this is a multibagger", "accumulate on dips", "sell before results", "entry at 210", "TP 900", "₹1,250 target", "Rs 1,200 is coming", "exit at 300", "entry around 210"])
    assert.equal(looksLikeTip(s), true, s);
});

test("looksLikeTip lets ordinary words through", () => {
  for (const s of ["buyers are pricing power", "sellers dominate", "targeted subsidies", "exit poll",
    "entry barriers are high", "a ₹8 lakh crore market", "Great read on transmission", "Rs 2 trillion capex", "capex of ₹1,200 crore", "Rs 10,000 crore order book", "₹1,200 cr",
    "Keeping ₹23 of every ₹100 is impressive", "₹17 per ₹100 of sales", "the 2030 target", "target of 2030"])
    assert.equal(looksLikeTip(s), false, s);
});
