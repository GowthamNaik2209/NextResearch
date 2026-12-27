import test from "node:test";
import assert from "node:assert/strict";
import { brief, signedPct, signedCr, signedCrore, timeIst, inrPrice } from "./format";
import { shortName } from "./short-names";
import { listSectors } from "../sector-content";

test("moves are signed with the true minus", () => {
  assert.equal(signedPct(0.865, 2), "+0.87%");
  assert.equal(signedPct(-5.389, 2), "−5.39%");
  assert.equal(signedPct(0, 2), "0.00%");
  assert.equal(signedPct(-0.001, 2), "0.00%");
  assert.equal(signedPct(9.44, 1), "+9.4%");
});

test("money and times", () => {
  assert.equal(signedCr(3344.6), "+₹3,345 cr");
  assert.equal(signedCr(-1250), "−₹1,250 cr");
  assert.equal(signedCr(684), "+₹684 cr");
  assert.equal(signedCrore(684), "+₹684 Cr");
  assert.equal(signedCrore(-1250), "−₹1,250 Cr");
  assert.equal(signedCrore(0), "₹0 Cr");
  assert.equal(signedCrore(NaN), "not available");
  assert.equal(timeIst(Date.parse("2026-12-07T15:37:00Z")), "9:07 pm");
  assert.equal(timeIst(Date.parse("2026-12-07T06:30:00Z")), "12:00 pm");
  assert.equal(timeIst(Date.parse("2026-12-07T03:26:00Z")), "8:56 am");
  assert.equal(inrPrice(2664.6), "₹2,664.60");
});

test("lakh grouping above 99,999", () => {
  assert.equal(signedCr(123456), "+₹1,23,456 cr");
  assert.equal(signedCr(-1234567), "−₹12,34,567 cr");
  assert.equal(inrPrice(123456.5), "₹1,23,456.50");
});

test("every live industry and policy module has a short name", () => {
  for (const s of listSectors().filter((x) => !x.muted && x.category !== "index")) {
    const n = shortName(s.slug, s.name);
    assert.ok(n.bar && n.bar.length <= 30, s.slug);
    assert.ok(n.headline, s.slug);
  }
  assert.equal(shortName("itservices").headline, "IT");
});

test("short names are explicit for every live module, not fallbacks", () => {
  for (const s of listSectors().filter((x) => !x.muted && x.category !== "index")) {
    assert.notEqual(shortName(s.slug).bar, s.slug, `${s.slug} missing from the map`);
  }
});

test("unknown slugs fall back to the module name", () => {
  assert.deepEqual(shortName("zzz", "Zed Module"), { bar: "Zed Module", headline: "Zed Module" });
});

test("tiny, huge and non-finite values never print NaN", () => {
  // Below display precision: the signed zero form.
  assert.equal(signedPct(5e-7, 2), "0.00%");
  assert.equal(signedPct(-3e-7, 2), "0.00%");
  assert.equal(signedPct(1e-9, 1), "0.0%");
  assert.equal(signedPct(0.004, 2), "0.00%");
  assert.equal(signedPct(0.005, 2), "+0.01%");
  // Non-finite: "not available".
  for (const v of [Infinity, -Infinity, NaN]) {
    assert.equal(signedPct(v, 2), "not available", String(v));
    assert.equal(signedCr(v), "not available", String(v));
    assert.equal(inrPrice(v), "not available", String(v));
  }
  assert.doesNotMatch(signedPct(1e21, 2), /NaN/);
  assert.match(signedPct(1e21, 2), /^\+/);
  assert.doesNotMatch(signedPct(-1e21, 1), /NaN/);
});

test("brief: first sentence, abbreviations and decimals kept, long ones cut on a word", () => {
  assert.equal(
    brief("HDFC Bank Limited discloses that Mr. Rakesh Singh, a member of the Senior Management, has tendered his resignation. The resignation will take effect from February 28, 2027."),
    "HDFC Bank Limited discloses that Mr. Rakesh Singh, a member of the Senior Management, has tendered his resignation.",
  );
  assert.equal(
    brief("Indigo Paints Limited board approved a buyback of up to 14,28,571 equity shares at Rs. 1,400 per share, totaling Rs. 200 crores. The buyback represents 3.00% of paid-up capital."),
    "Indigo Paints Limited board approved a buyback of up to 14,28,571 equity shares at Rs. 1,400 per share, totaling Rs. 200 crores.",
  );
  const long = brief("Solara Active Pharma Sciences Limited approved the conversion of 33,793 partly paid-up Rights Equity Shares into fully paid-up equity shares on December 07, 2026 following the receipt of call monies from the holders of those shares under the rights issue. More text.");
  assert.ok(long.length <= 180 && long.endsWith("…") && !long.includes("More text"), long);
  assert.ok(!/\s…$/.test(long));
  assert.equal(brief("Short one"), "Short one");
  assert.equal(brief("  Spaces   collapse.  "), "Spaces collapse.");
});
