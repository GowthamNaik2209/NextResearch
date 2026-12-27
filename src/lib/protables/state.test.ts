import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PREF, addChip, removeChip, toggleChip, moveChip, dropSpot, dropIndex, layerRows, nextProSort, applyTable, parsePref, mergePrefs, phonePref,
  type ProPref, type ProRow,
} from "./state";

const pref = (ids: string[], sort = { id: "mcap", desc: true }): ProPref => ({ chips: ids.map((id) => ({ id, on: true })), sort });
const row = (name: string, values: ProRow["values"], layer = "L"): ProRow => ({ ticker: name.toUpperCase(), name, layer, values, why: {} });
const names = (r: ProRow[]) => r.map((x) => x.name);

test("addChip appends a shown chip and does not mutate", () => {
  const p = pref(["mcap"]);
  const q = addChip(p, "pe");
  assert.deepEqual(q.chips, [{ id: "mcap", on: true }, { id: "pe", on: true }]);
  assert.equal(p.chips.length, 1);
});

test("addChip on a hidden chip shows it again", () => {
  const p: ProPref = { chips: [{ id: "pe", on: false }], sort: { id: "mcap", desc: true } };
  assert.deepEqual(addChip(p, "pe").chips, [{ id: "pe", on: true }]);
});

test("toggleChip keeps the chip, removeChip drops it", () => {
  const p = pref(["mcap", "pe"]);
  assert.deepEqual(toggleChip(p, "pe").chips, [{ id: "mcap", on: true }, { id: "pe", on: false }]);
  assert.deepEqual(removeChip(p, "pe").chips, [{ id: "mcap", on: true }]);
});

test("moveChip reorders", () => {
  const p = pref(["a", "b", "c"]);
  assert.deepEqual(moveChip(p, 0, 2).chips.map((c) => c.id), ["b", "c", "a"]);
  assert.deepEqual(moveChip(p, 2, 0).chips.map((c) => c.id), ["c", "a", "b"]);
  assert.equal(moveChip(p, 5, 0), p);
});

test("hiding or removing the sorted column resets sort to market cap", () => {
  const p = pref(["mcap", "pe"], { id: "pe", desc: false });
  assert.deepEqual(toggleChip(p, "pe").sort, { id: "mcap", desc: true });
  assert.deepEqual(removeChip(p, "pe").sort, { id: "mcap", desc: true });
  assert.deepEqual(removeChip(p, "mcap").sort, { id: "pe", desc: false });
});

test("nextProSort: first tap direction by format, second tap flips", () => {
  assert.deepEqual(nextProSort({ id: "mcap", desc: true }, "name"), { id: "name", desc: false });
  assert.deepEqual(nextProSort({ id: "mcap", desc: true }, "layer"), { id: "layer", desc: false });
  assert.deepEqual(nextProSort({ id: "mcap", desc: true }, "pe"), { id: "pe", desc: false });
  assert.deepEqual(nextProSort({ id: "mcap", desc: true }, "ret1y"), { id: "ret1y", desc: true });
  assert.deepEqual(nextProSort({ id: "name", desc: false }, "name"), { id: "name", desc: true });
  assert.deepEqual(nextProSort({ id: "ret1y", desc: true }, "ret1y"), { id: "ret1y", desc: false });
});

test("applyTable: a filter keeps passing rows and counts left out and no reading", () => {
  const rows = [row("a", { aboveSma200: 5 }), row("b", { aboveSma200: -2 }), row("c", { aboveSma200: null }), row("d", { aboveSma200: 1 })];
  const out = applyTable(rows, pref(["aboveSma200"], { id: "name", desc: false }));
  assert.deepEqual(names(out.rows), ["a", "d"]);
  assert.equal(out.leftOut, 2);
  assert.equal(out.noReading, 1);
  assert.deepEqual(out.filters.map((m) => m.id), ["aboveSma200"]);
  assert.deepEqual(out.columns.map((m) => m.id), ["aboveSma200"]);
});

test("applyTable: two filters combine; a hidden filter does not apply", () => {
  const rows = [row("a", { aboveSma200: 5, macdUp: true }), row("b", { aboveSma200: 5, macdUp: false })];
  const p = pref(["aboveSma200", "macdUp"], { id: "name", desc: false });
  assert.deepEqual(names(applyTable(rows, p).rows), ["a"]);
  assert.deepEqual(names(applyTable(rows, toggleChip(p, "macdUp")).rows), ["a", "b"]);
});

test("applyTable: a filter nobody passes gives no rows", () => {
  const out = applyTable([row("a", { rsiBelow30: 50 })], pref(["rsiBelow30"], { id: "name", desc: false }));
  assert.deepEqual(out.rows, []);
  assert.equal(out.leftOut, 1);
});

test("applyTable: columns are shown chips in chip order, unknown ids skipped", () => {
  const p: ProPref = { chips: [{ id: "pe", on: true }, { id: "gone", on: true }, { id: "pb", on: false }, { id: "mcap", on: true }], sort: { id: "name", desc: false } };
  assert.deepEqual(applyTable([], p).columns.map((m) => m.id), ["pe", "mcap"]);
});

test("applyTable: blanks last both ways", () => {
  const rows = [row("a", { mcap: 5 }), row("b", { mcap: null }), row("c", { mcap: 9 }), row("d", {})];
  const p = pref(["mcap"]);
  assert.deepEqual(names(applyTable(rows, p).rows), ["c", "a", "b", "d"]);
  assert.deepEqual(names(applyTable(rows, { ...p, sort: { id: "mcap", desc: false } }).rows), ["a", "c", "b", "d"]);
});

test("applyTable: Yes before No when high to low, reverse low to high, blanks last", () => {
  const rows = [row("a", { macdUp: false }), row("b", { macdUp: true }), row("c", { macdUp: null })];
  const hidden = (desc: boolean): ProPref => ({ chips: [{ id: "macdUp", on: false }], sort: { id: "macdUp", desc } });
  assert.deepEqual(names(applyTable(rows, hidden(true)).rows), ["b", "a", "c"]);
  assert.deepEqual(names(applyTable(rows, hidden(false)).rows), ["a", "b", "c"]);
});

test("applyTable: text sorts A to Z, company column uses the name", () => {
  const rows = [row("Zed", { layer: "Mid" }, "x"), row("Amy", { layer: "Top" }), row("Bob", { layer: null })];
  const byLayer = applyTable(rows, pref(["layer"], { id: "layer", desc: false })).rows;
  assert.deepEqual(names(byLayer), ["Zed", "Amy", "Bob"]);
  assert.deepEqual(names(applyTable(rows, pref(["layer"], { id: "name", desc: false })).rows), ["Amy", "Bob", "Zed"]);
  assert.deepEqual(names(applyTable(rows, pref(["layer"], { id: "name", desc: true })).rows), ["Zed", "Bob", "Amy"]);
});

test("applyTable does not mutate the input", () => {
  const rows = [row("b", { mcap: 1 }), row("a", { mcap: 2 })];
  applyTable(rows, pref(["mcap"]));
  assert.deepEqual(names(rows), ["b", "a"]);
});

test("parsePref: a good set round-trips", () => {
  const p = pref(["mcap", "pe"], { id: "pe", desc: false });
  assert.deepEqual(parsePref(JSON.parse(JSON.stringify(p))), p);
});

test("parsePref: unknown and duplicate ids dropped, order kept", () => {
  const raw = { chips: [{ id: "pe", on: true }, { id: "removedMetric", on: true }, { id: "mcap", on: false }, { id: "pe", on: false }], sort: { id: "pe", desc: true } };
  assert.deepEqual(parsePref(raw).chips, [{ id: "pe", on: true }, { id: "mcap", on: false }]);
});

test("parsePref: a sort on a dropped or hidden metric falls back to market cap", () => {
  const dropped = { chips: [{ id: "pe", on: true }], sort: { id: "removedMetric", desc: false } };
  assert.deepEqual(parsePref(dropped).sort, { id: "mcap", desc: true });
  const hidden = { chips: [{ id: "pe", on: false }], sort: { id: "pe", desc: false } };
  assert.deepEqual(parsePref(hidden).sort, { id: "mcap", desc: true });
  const bad = { chips: [{ id: "pe", on: true }], sort: { id: "pe", desc: "up" } };
  assert.deepEqual(parsePref(bad).sort, { id: "mcap", desc: true });
  const name = { chips: [{ id: "pe", on: true }], sort: { id: "name", desc: false } };
  assert.deepEqual(parsePref(name).sort, { id: "name", desc: false });
});

test("parsePref: junk gives the default set", () => {
  for (const junk of [null, undefined, 5, "x", [], {}, { chips: "no" }, { chips: [{ id: "gone", on: true }], sort: {} }]) {
    assert.deepEqual(parsePref(junk), DEFAULT_PREF);
  }
});

test("mergePrefs: account wins; browser set uploads when account has none", () => {
  const local = pref(["pe"], { id: "pe", desc: false });
  const account = pref(["pb"], { id: "pb", desc: false });
  assert.deepEqual(mergePrefs(local, null), { pref: local, upload: true });
  assert.deepEqual(mergePrefs(local, account), { pref: account, upload: false });
  assert.deepEqual(mergePrefs(null, account), { pref: account, upload: false });
  assert.deepEqual(mergePrefs(null, null), { pref: DEFAULT_PREF, upload: false });
});

test("DEFAULT_PREF matches the spec", () => {
  assert.deepEqual(DEFAULT_PREF.chips.filter((c) => c.on).map((c) => c.id), ["mcap", "pe", "roce", "revGrowth", "netMargin", "ret1y", "trendPct", "rsi14", "aboveSma200"]);
  assert.deepEqual(DEFAULT_PREF.chips.filter((c) => !c.on).map((c) => c.id), ["pb", "promoters", "base1"]);
  assert.deepEqual(DEFAULT_PREF.sort, { id: "mcap", desc: true });
});

test("dropSpot: the chip nearest the pointer and which side of it, in a gap or just past a line's end", () => {
  // Two lines of chips: 0,1,2 on top (y 0-28), 3,4 below (y 34-62); 6 px gaps.
  const rects = [
    { i: 0, left: 0, right: 100, top: 0, bottom: 28 },
    { i: 1, left: 106, right: 160, top: 0, bottom: 28 },
    { i: 2, left: 166, right: 260, top: 0, bottom: 28 },
    { i: 3, left: 0, right: 80, top: 34, bottom: 62 },
    { i: 4, left: 86, right: 200, top: 34, bottom: 62 },
  ];
  assert.deepEqual(dropSpot(rects, 120, 14), { i: 1, after: false }); // left half of a chip
  assert.deepEqual(dropSpot(rects, 150, 14), { i: 1, after: true }); // right half
  assert.deepEqual(dropSpot(rects, 162, 14), { i: 1, after: true }); // the gap, nearer chip 1
  assert.deepEqual(dropSpot(rects, 165, 14), { i: 2, after: false }); // the same gap, nearer chip 2
  assert.deepEqual(dropSpot(rects, 290, 14), { i: 2, after: true }); // just past the end of the top line
  assert.deepEqual(dropSpot(rects, 240, 48), { i: 4, after: true }); // past the end of line 2, not chip 2 above
  assert.deepEqual(dropSpot(rects, 50, 30), { i: 0, after: false }); // between the lines, nearer the top one
  assert.equal(dropSpot(rects, 100, 300), null); // far below: no drop
  assert.equal(dropSpot(rects, 600, 14), null); // far to the side: no drop
  assert.equal(dropSpot([], 0, 0), null);
});

test("dropIndex turns a spot into moveChip's index: the chip lands where it was let go", () => {
  const p = pref(["a", "b", "c", "d", "e"]);
  const ids = (from: number, spot: { i: number; after: boolean }) => moveChip(p, from, dropIndex(from, spot)).chips.map((c) => c.id).join("");
  assert.equal(ids(4, { i: 2, after: true }), "abced"); // past the end of a line holding c
  assert.equal(ids(0, { i: 2, after: false }), "bacde"); // in front of c
  assert.equal(ids(0, { i: 1, after: true }), "bacde"); // the same gap, from the other chip
  assert.equal(ids(0, { i: 4, after: true }), "bcdea"); // to the very end
  assert.equal(ids(3, { i: 0, after: false }), "dabce"); // to the very start
  assert.equal(ids(2, { i: 2, after: true }), "abcde"); // onto itself: no move
  assert.equal(ids(2, { i: 3, after: false }), "abcde"); // just behind itself: no move
});

test("layerRows keeps one layer's companies and shows that layer's exposure", () => {
  const a: ProRow = { ...row("a", { exposure: "Mixed", strength: "Medium" }), zones: { coaches: { label: "Coaches", exposure: "Direct", strength: "High" }, track: { label: "Track", exposure: "Supplier", strength: "Low" } } };
  const b: ProRow = { ...row("b", { exposure: "Direct", strength: "Low" }), zones: { track: { label: "Track", exposure: "Direct", strength: null } } };
  const c = row("c", {}); // no zones known: never in a layer
  const t = layerRows([a, b, c], "track");
  assert.equal(t.label, "Track");
  assert.deepEqual(names(t.rows), ["a", "b"]);
  assert.equal(t.rows[0].values.exposure, "Supplier");
  assert.equal(t.rows[0].layer, "Track");
  assert.equal(t.rows[0].values.strength, "Low");
  assert.equal(t.rows[1].values.strength, null);
  assert.equal(t.rows[1].why.strength, "Not classified here");
  assert.equal(a.values.exposure, "Mixed", "the input rows are not changed");
  assert.deepEqual(layerRows([a, b, c], "nowhere"), { rows: [], label: null });
  assert.deepEqual(layerRows([a, b], null), { rows: [a, b], label: null });
});

test("layerRows works out Share of revenue and Size rank within the layer", () => {
  const z = { track: { label: "Track", exposure: "Direct", strength: "High" } };
  const a: ProRow = { ...row("a", { revenue: 300, mcap: 50, revShare: 10, sizeRank: 4 }), zones: z };
  const b: ProRow = { ...row("b", { revenue: 100, mcap: 90, revShare: 5, sizeRank: 2 }), zones: z };
  const c: ProRow = { ...row("c", { revenue: 600, mcap: 900, revShare: 85, sizeRank: 1 }) };
  const t = layerRows([a, b, c], "track");
  assert.deepEqual(t.rows.map((r) => [r.ticker, r.values.revShare, r.values.sizeRank]), [["A", 75, 2], ["B", 25, 1]]);
  assert.equal(a.values.sizeRank, 4, "the input rows are not changed");
});

test("phonePref: four columns; price to book where most have no ROCE", () => {
  const row = (ticker: string, lender: boolean): ProRow => ({ ticker, name: ticker, layer: "", values: { roce: lender ? null : 12 }, why: lender ? { roce: "Not meaningful for a lender" } : {} });
  const on = (p: ProPref) => p.chips.filter((c) => c.on).map((c) => c.id);
  assert.deepEqual(on(phonePref([row("A", false), row("B", false), row("C", true)])), ["mcap", "pe", "roce", "ret1y"]);
  assert.deepEqual(on(phonePref([])), ["mcap", "pe", "roce", "ret1y"]);
  const lenders = phonePref([row("A", true), row("B", true), row("C", false)]);
  assert.deepEqual(on(lenders), ["mcap", "pe", "pb", "ret1y"]);
  assert.equal(lenders.chips.length, 4);
  assert.deepEqual(lenders.sort, DEFAULT_PREF.sort);
});
