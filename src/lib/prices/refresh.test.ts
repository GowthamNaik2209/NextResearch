import { test } from "node:test";
import assert from "node:assert/strict";
import { deleteWhere, KEEP_BEFORE, storeKeys } from "./refresh";

const FIRST = new Date("2026-11-20T00:00:00Z");
const CUTOFF = new Date("2000-01-01T00:00:00Z");
const MID = "NIFTYMIDCAP150.NS";
const KEEP = new Date(`${KEEP_BEFORE[MID]}T00:00:00Z`);

test("Midcap 150 keeps its imported older bars in every refresh mode", () => {
  assert.equal(KEEP_BEFORE[MID], "2019-01-14");
  assert.deepEqual(deleteWhere(MID, "replaceAll", FIRST, CUTOFF), { key: MID, AND: [{ day: { gte: KEEP } }] });
  assert.deepEqual(deleteWhere(MID, "recent", FIRST, CUTOFF), { key: MID, day: { gte: FIRST }, AND: [{ day: { gte: KEEP } }] });
  assert.deepEqual(deleteWhere(MID, "topUp", FIRST, CUTOFF), { key: MID, OR: [{ day: { gte: FIRST } }, { day: { lt: CUTOFF } }], AND: [{ day: { gte: KEEP } }] });
});

test("a normal key's delete conditions are exactly as before", () => {
  assert.deepEqual(deleteWhere("LT", "replaceAll", FIRST, CUTOFF), { key: "LT" });
  assert.deepEqual(deleteWhere("LT", "recent", FIRST, CUTOFF), { key: "LT", day: { gte: FIRST } });
  assert.deepEqual(deleteWhere("LT", "topUp", FIRST, CUTOFF), { key: "LT", OR: [{ day: { gte: FIRST } }, { day: { lt: CUTOFF } }] });
});

test("Nifty 500 stocks and the broad indices are deep", () => {
  const keys = storeKeys();
  const by = new Map(keys.map((k) => [k.key, k]));
  for (const k of ["^CRSLDX", MID, "NIFTYSMLCAP250.NS"]) assert.equal(by.get(k)?.deep, true, k);
  const stocks = keys.filter((k) => !k.benchmark);
  const deep = stocks.filter((k) => k.deep).length;
  assert.ok(deep > 50, `deep stocks ${deep}`);
  assert.ok(deep < stocks.length, "not every stock is deep");
});
