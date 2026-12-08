// The landing screens' per-company rules on fixture records (no database): ROCE only where it means
// something (one rule with the rule-based baskets and Pro tables), and latest-year revenue growth as
// the stock pop-up reads it, so a company whose note says the latest year misleads never tops a screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SupplierFinancials } from "./index";
import { companyRoceMeaningful, latestRevGrowth } from "./insights";
import { roceMeaningful } from "@/lib/baskets/ideas";

const f = (o: Partial<SupplierFinancials> = {}): SupplierFinancials => ({
  ticker: "FIXTURE",
  rev: [1000, 1100, 1200, 1300, 1500],
  np: [100, 110, 120, 130, 150],
  kpi: [20, 300, 1, 25, 18, 10],
  kind: "operating",
  ...o,
});

test("one ROCE rule: the screens, the rule-based baskets and Pro tables agree", () => {
  assert.equal(companyRoceMeaningful(f()), true);
  // A loss in the latest year, no P/E, negative equity: not meaningful.
  assert.equal(companyRoceMeaningful(f({ np: [100, 110, 120, 130, -5] })), false);
  assert.equal(companyRoceMeaningful(f({ kpi: [-8, 300, 1, 25, 18, 10] })), false);
  assert.equal(companyRoceMeaningful(f({ kpi: [20, -40, 1, 25, 18, 10] })), false);
  // No figures for the latest year (a new listing, a year-end change): its profit isn't shown to be real.
  assert.equal(companyRoceMeaningful(f({ np: [100, 110, 120, 130, null] })), false);
  // A lender's ROCE means nothing.
  assert.equal(companyRoceMeaningful(f({ kind: "lender" })), false);
  // The same answers as the baskets' rule on the same figures; the latest column is the last one, however many there are.
  assert.equal(roceMeaningful({ roce: 25, pe: 20, book: 300, np: [100, 110, 120, 130, null], kind: "operating" }), false);
  assert.equal(roceMeaningful({ roce: 25, pe: 20, book: 300, np: [100, 110, 120, 130, 140, 150], kind: "operating" }), true);
});

test("latest-year revenue growth: the pop-up's figure, none when its note says the latest year misleads", () => {
  assert.ok(Math.abs(latestRevGrowth(f())! - (1500 / 1300 - 1) * 100) < 1e-9);
  // A reverse merger tops "Fastest revenue growth" no more: the pop-up says "See note".
  assert.equal(latestRevGrowth(f({ rev: [10, 11, 12, 13, 900], note: "FY26 figures reflect a reverse merger; not comparable" })), null);
  assert.equal(latestRevGrowth(f({ screenOut: true, note: "Latest year dominated by a one-off" })), null);
  // The latest column not out yet: no latest-year growth.
  assert.equal(latestRevGrowth(f({ rev: [1000, 1100, 1200, 1300, null] })), null);
});
