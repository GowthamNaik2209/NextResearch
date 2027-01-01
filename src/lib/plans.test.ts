import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PRICES, planFaq, proFreeNow, proPriceLine, proStatus, rupees } from "./plans";

const lastMinute = new Date("2027-03-31T23:59:00+05:30");
const after = new Date("2027-04-01T00:00:00+05:30");

test("prices are the owner's (1 Jan 2027)", () => {
  assert.deepEqual(PRICES, { pro: { launch: 399, regular: 899 }, firm: { launch: 1249, regular: 2500 } });
  assert.equal(rupees(1249), "₹1,249");
});

test("Pro is free through the last minute of 31 March 2027 in India, and not a minute more", () => {
  assert.equal(proFreeNow(lastMinute), true);
  assert.equal(proFreeNow(after), false);
});

test("past the date, with no payments built, nothing claims a charge has started", () => {
  assert.equal(proStatus(lastMinute), "free until 31 March 2027");
  assert.equal(proStatus(after), "free for now");
  for (const s of [proPriceLine(after), ...planFaq(after).map((f) => f.a)]) assert.ok(!s.includes("31 March"), s);
});

test("prices are typed only in plans.ts", () => {
  for (const f of ["app/pricing/page.tsx", "app/terms/page.tsx", "components/ProTag.tsx", "components/UserMenu.tsx", "components/landing/FaqSection.tsx", "lib/assistant/guide.ts"]) {
    assert.doesNotMatch(readFileSync(join(process.cwd(), "src", f), "utf8"), /\b(399|899|1,?249|2,?500)\b|31 March/, f);
  }
});
