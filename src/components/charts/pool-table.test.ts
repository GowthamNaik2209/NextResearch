import { test } from "node:test";
import assert from "node:assert/strict";
import { firstDesc, nextSort, sortRows } from "./pool-table";

type R = { name: string; v: number | null };
const rows: R[] = [
  { name: "beta", v: 5 },
  { name: "Alpha", v: null },
  { name: "gamma", v: 12 },
  { name: "delta", v: -3 },
  { name: "Epsilon", v: 5 },
];
const names = (rs: R[]) => rs.map((r) => r.name);

test("a number column sorts high to low, then low to high, with no figure last both ways", () => {
  assert.deepEqual(names(sortRows(rows, { key: "rev", desc: true }, (r) => r.v)), ["gamma", "beta", "Epsilon", "delta", "Alpha"]);
  assert.deepEqual(names(sortRows(rows, { key: "rev", desc: false }, (r) => r.v)), ["delta", "beta", "Epsilon", "gamma", "Alpha"]);
});

test("non-finite values count as no figure", () => {
  const rs: R[] = [{ name: "a", v: Infinity }, { name: "b", v: 1 }, { name: "c", v: NaN }];
  assert.deepEqual(names(sortRows(rs, { key: "pe", desc: false }, (r) => r.v)), ["b", "a", "c"]);
});

test("names sort A to Z ignoring case, then Z to A", () => {
  assert.deepEqual(names(sortRows(rows, { key: "name", desc: false }, (r) => r.name)), ["Alpha", "beta", "delta", "Epsilon", "gamma"]);
  assert.deepEqual(names(sortRows(rows, { key: "name", desc: true }, (r) => r.name)), ["gamma", "Epsilon", "delta", "beta", "Alpha"]);
});

test("the first tap is best first: high for most figures, low for bad loans and the combined ratio, A to Z for names", () => {
  assert.equal(firstDesc("rev"), true);
  assert.equal(firstDesc("pe"), true);
  assert.equal(firstDesc("gnpa"), false);
  assert.equal(firstDesc("nnpa"), false);
  assert.equal(firstDesc("combined"), false);
  assert.equal(firstDesc("name"), false);
});

test("tapping the sorted column reverses it; tapping another starts at its first direction", () => {
  assert.deepEqual(nextSort({ key: "rev", desc: true }, "rev"), { key: "rev", desc: false });
  assert.deepEqual(nextSort({ key: "rev", desc: false }, "gnpa"), { key: "gnpa", desc: false });
  assert.deepEqual(nextSort({ key: "gnpa", desc: false }, "name"), { key: "name", desc: false });
});

test("the input is not changed", () => {
  const copy = rows.map((r) => ({ ...r }));
  sortRows(rows, { key: "rev", desc: true }, (r) => r.v);
  assert.deepEqual(rows, copy);
});
