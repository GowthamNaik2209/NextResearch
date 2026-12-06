import { test } from "node:test";
import assert from "node:assert/strict";
import { PRO_METRIC_BY_ID, type ProMetric } from "./catalogue";
import type { ProRow } from "./state";
import { PROJECTION_DISCLAIMER } from "@/components/baskets/projection-view";
import { NOT_ADVICE, STILL_LOADING_NOTE, proTableFileName, proTableSheets } from "./workbook";

const M = (id: string): ProMetric => {
  const m = PRO_METRIC_BY_ID.get(id);
  if (!m) throw new Error(`no metric ${id}`);
  return m;
};
const row = (ticker: string, name: string, values: ProRow["values"], why: ProRow["why"] = {}): ProRow => ({ ticker, name, layer: "Towers", values, why });
const asOf = { figures: "2026-12-04", prices: "2026-12-04", holdings: "2026-09-30" };

test("header lines: industry, as-of dates, the filters by name, the not-advice line, then the column header", () => {
  const [sh] = proTableSheets({
    name: "Power Transmission & Grid",
    asOf,
    columns: [M("mcap"), M("aboveSma200"), M("rsiBelow30")],
    rows: [row("KEC", "KEC International", { mcap: 24_000, aboveSma200: 3.1, rsiBelow30: 22 })],
    filters: [M("aboveSma200"), M("rsiBelow30")],
  });
  assert.equal(sh.rows[0][0], "Power Transmission & Grid");
  assert.match(String(sh.rows[1][0]), /^Figures as of 4 Dec 2026/);
  assert.match(String(sh.rows[1][0]), /30 Sep 2026/);
  assert.equal(sh.rows[2][0], "Filters: Above SMA 200 + RSI below 30");
  assert.equal(sh.rows[3][0], "For information only, not investment advice.");
  assert.deepEqual(sh.rows[4].slice(0, 3), ["Company", "Ticker", "Layer"]);
  // Frozen through the column-label row, so the labels stay in view.
  assert.equal(sh.freezeRows, 5);
  assert.ok(sh.bold?.includes(4));
  const text = sh.rows.flat().map(String);
  assert.ok(!text.includes(PROJECTION_DISCLAIMER), "no projection column: no projection disclaimer");
  assert.ok(!text.includes(STILL_LOADING_NOTE), "a complete answer: no loading note");
});

test("a projection column adds the projection disclaimer; the advice line stays; the freeze moves to the labels", () => {
  const [sh] = proTableSheets({
    name: "Railways",
    asOf,
    columns: [M("mcap"), M("base1")],
    rows: [row("RVNL", "Rail Vikas Nigam", { mcap: 72_000, base1: 12.5 })],
    filters: [],
  });
  const head = sh.rows.findIndex((r) => r[0] === "Company");
  assert.equal(sh.rows[head - 2][0], NOT_ADVICE);
  assert.equal(sh.rows[head - 1][0], PROJECTION_DISCLAIMER);
  assert.equal(sh.freezeRows, head + 1);
  assert.ok(sh.bold?.includes(head));
  assert.equal(sh.rows[head + 1][4], 12.5);
});

test("a part-loaded answer says some prices were still loading", () => {
  const [sh] = proTableSheets({ name: "Railways", asOf, columns: [M("pe")], rows: [], filters: [], partial: true });
  assert.equal(sh.rows[2][0], "Some prices were still loading when this file was made.");
  const head = sh.rows.findIndex((r) => r[0] === "Company");
  assert.equal(head, 5);
  assert.equal(sh.freezeRows, 6);
  assert.ok(sh.rows.some((r) => r[0] === NOT_ADVICE));
});

test("no filters says so; zero rows still gives every header line", () => {
  const [sh] = proTableSheets({ name: "Railways", asOf: { figures: "2026-12-04", prices: null, holdings: null }, columns: [M("pe")], rows: [], filters: [] });
  assert.equal(sh.rows.length, 5);
  assert.equal(sh.rows[2][0], "No filters");
  assert.equal(sh.rows[3][0], NOT_ADVICE);
  assert.equal(sh.rows[4][0], "Company");
});

test("columns follow the chip order; numbers stay numbers; a blank is empty, not a dash", () => {
  const [sh] = proTableSheets({
    name: "Railways",
    asOf,
    columns: [M("pe"), M("mcap"), M("supertrendUp"), M("layer")],
    rows: [row("RVNL", "Rail Vikas Nigam", { pe: null, mcap: 72_000.4, supertrendUp: true, layer: "EPC" }, { pe: "Loss-making" })],
    filters: [],
  });
  const head = sh.rows[4].map(String);
  assert.ok(head[3].startsWith("P/E"));
  assert.ok(head[4].startsWith("Market cap"));
  assert.ok(head[5].startsWith("Supertrend up"));
  assert.equal(head[6], "Layer");
  const r = sh.rows[5];
  assert.deepEqual(r.slice(0, 3), ["Rail Vikas Nigam", "RVNL", "Towers"]);
  assert.equal(r[3], null);
  assert.notEqual(r[3], "—");
  assert.equal(typeof r[4], "number");
  assert.equal(r[5], "Yes");
  assert.equal(r[6], "EPC");
});

test("file name: pro-table-<slug>-<YYYY-MM-DD>.xlsx", () => {
  assert.equal(proTableFileName("transmission", new Date(2026, 11, 5, 9, 30)), "pro-table-transmission-2026-12-05.xlsx");
  assert.equal(proTableFileName("nifty-500", new Date(2026, 0, 9)), "pro-table-nifty-500-2026-01-09.xlsx");
});

test("a figure from a one-off year gets a Note column naming it; none without one", () => {
  const flagged: ProRow = { ...row("JSWSTEEL", "JSW Steel", { revGrowth: 12, netMargin: 30 }), flag: { netMargin: "FY26 looks like a one-off year: other income." } };
  const [sh] = proTableSheets({ name: "Steel", asOf, columns: [M("revGrowth"), M("netMargin")], rows: [flagged, row("TATASTEEL", "Tata Steel", { revGrowth: 5, netMargin: 4 })], filters: [] });
  const head = sh.rows.findIndex((r) => r[0] === "Company");
  assert.equal(sh.rows[head].at(-1), "Note");
  assert.equal(sh.rows[head + 1].at(-1), "Net margin: FY26 looks like a one-off year: other income.");
  assert.equal(sh.rows[head + 2].at(-1), null);
  const [plain] = proTableSheets({ name: "Steel", asOf, columns: [M("revGrowth")], rows: [flagged], filters: [] });
  assert.notEqual(plain.rows[plain.rows.findIndex((r) => r[0] === "Company")].at(-1), "Note");
});
