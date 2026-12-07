import test from "node:test";
import assert from "node:assert/strict";
import { signedPct, signedCr, timeIst, inrPrice } from "./format";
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
