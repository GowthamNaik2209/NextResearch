import { test } from "node:test";
import assert from "node:assert/strict";
import { FISCAL_YEARS } from "./financials/rows";
import { fyIndexOf, fyLabel, fyName, latestFy, latestFyIndex } from "./fiscal-years";
import { detectOutlier } from "./baskets/outliers";
import { kpiScreens, turnarounds, type KpiStock } from "./baskets/kpi-screens";

// The columns as they read after the roll to FY27, and a six-year set.
const FY27 = [2023, 2024, 2025, 2026, 2027];
const SIX = [2022, 2023, 2024, 2025, 2026, 2027];

test("labels and the latest year come from the columns", () => {
  assert.equal(fyName(2026), "FY26");
  assert.equal(latestFy(), `FY${String(FISCAL_YEARS[FISCAL_YEARS.length - 1]).slice(-2)}`);
  assert.equal(latestFy(FY27), "FY27");
  assert.equal(latestFyIndex(FY27), 4);
  assert.equal(fyLabel(0, FY27), "FY23");
  assert.equal(fyIndexOf("FY27", FY27), 4);
  assert.equal(fyIndexOf("fy24", FY27), 1);
  assert.equal(fyIndexOf("FY22", FY27), -1, "rolled out of the columns");
  assert.equal(latestFy(SIX), "FY27");
  assert.equal(latestFyIndex(SIX), 5);
});

test("one-off years after the roll to FY27: the note's year and the detector's labels follow the columns", () => {
  const note = (n: string) => ({ rev: [100, 110, 120, 130, 140], np: [10, 11, 12, 13, 14], note: n });
  // A note on the latest year flags it, named FY27.
  assert.deepEqual(detectOutlier(note("FY27 profit includes a one-off gain on a land sale"), FY27)?.year, "FY27");
  // A note on FY26 is now about an earlier year: the latest year's own figures stay clean.
  assert.equal(detectOutlier(note("FY26 profit includes a one-off gain, so FY27 growth is flattered"), FY27), null);
  // A swing in the latest column is named FY27, not FY26.
  const jump = { rev: [1000, 1050, 1100, 1150, 1200], np: [50, 52, 55, 58, 400] };
  assert.equal(detectOutlier(jump, FY27)?.year, "FY27");
  assert.equal(detectOutlier(jump)?.year, latestFy());
  // Six columns: the sixth is the latest.
  const six = { rev: [1000, 1000, 1050, 1100, 1150, 1200], np: [50, 50, 52, 55, 58, 400] };
  assert.equal(detectOutlier(six, SIX)?.year, "FY27");
});

test("the KPI screens' years and wording follow the columns", () => {
  const co = (ticker: string, o: Partial<KpiStock> = {}): KpiStock => ({ ticker, name: ticker, mcapCr: 5000, pe: 20, roce: 20, rev: [1000, 1200, 1400, 1600, 1800], np: [100, 120, 140, 160, 180], ...o });
  const screens = kpiScreens([co("A")], FY27);
  const rule = (id: string) => screens.find((s) => s.id === id)!.rule;
  assert.match(rule("compounders"), /FY23→FY27/);
  assert.match(rule("garp"), /FY24→FY27/);
  assert.match(rule("turnarounds"), /FY23, FY24 or FY25, then profits in FY26 and FY27/);
  assert.match(rule("margins"), /from FY24 to FY27/);
  for (const s of screens) assert.doesNotMatch(s.rule + s.blurb, /FY22/, s.id);
  // A turnaround's loss year is named from the columns: the latest loss, in the third column, is FY25 now (FY24 before the roll).
  assert.equal(turnarounds([co("T", { np: [5, -40, -10, 60, 90] })], FY27)[0].stat, "loss FY25 → ₹90 Cr");
  // Six columns: the screens read the latest five (the first column is ignored).
  const six = co("S", { rev: [1, 1000, 1200, 1400, 1600, 1800], np: [-999, 100, 120, 140, 160, 180] });
  assert.deepEqual(kpiScreens([six], SIX).find((s) => s.id === "compounders")!.stocks.map((x) => x.ticker), ["S"]);
  // Today's columns read as they always have.
  assert.match(kpiScreens([co("A")]).find((s) => s.id === "compounders")!.rule, new RegExp(`${fyLabel(0)}→${latestFy()}`));
});
