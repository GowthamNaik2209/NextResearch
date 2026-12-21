import { test } from "node:test";
import assert from "node:assert/strict";
import { deleteWhere, INDEX_KEY, KEEP_BEFORE, needsWholeHistory, seriesDue, settleStart, storeKeys, topUpOrder } from "./refresh";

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
  assert.equal(by.get("CGPOWER")?.deep, true, "a Nifty 500 stock outside the Nifty 50");
  assert.equal(by.get("20MICRONS")?.deep, false, "a covered non-member stays shallow");
  assert.ok(deep > 50, `deep stocks ${deep}`);
  assert.ok(deep < stocks.length, "not every stock is deep");
});

test("needsWholeHistory: refetch forces whole history for a series at the five-year cut", () => {
  const recent = new Date("2026-12-01T00:00:00Z");
  assert.equal(needsWholeHistory({ atCut: true, fullAt: recent, stale: false, refetch: true }), true);
  assert.equal(needsWholeHistory({ atCut: true, fullAt: recent, stale: false, refetch: false }), false);
  assert.equal(needsWholeHistory({ atCut: true, fullAt: new Date("2026-10-01T00:00:00Z"), stale: false, refetch: false }), true);
  assert.equal(needsWholeHistory({ atCut: true, fullAt: recent, stale: true, refetch: false }), true);
  assert.equal(needsWholeHistory({ atCut: false, fullAt: recent, stale: true, refetch: true }), false);
});

test("topUpOrder: the Nifty 50 first, then the other benchmarks, then stocks, least recently checked first", () => {
  const keys = [
    { key: "LT", benchmark: false },
    { key: "TCS", benchmark: false },
    { key: "^BSESN", benchmark: true },
    { key: INDEX_KEY, benchmark: true },
    { key: "^CNXIT", benchmark: true },
  ];
  const checked: Record<string, number> = { LT: 5, TCS: 1, "^BSESN": 9, [INDEX_KEY]: 9, "^CNXIT": 2 };
  assert.deepEqual(
    topUpOrder(keys, (k) => checked[k]).map((k) => k.key),
    [INDEX_KEY, "^CNXIT", "^BSESN", "TCS", "LT"],
  );
  assert.equal(INDEX_KEY, "^NSEI");
});

const DAY_21 = new Date("2026-12-21T00:00:00Z");
const DAY_18 = new Date("2026-12-18T00:00:00Z");
const istAt = (hhmm: string, day = "2026-12-21") => Date.parse(`${day}T${hhmm}:00+05:30`);

test("settleStart: the evening re-read opens at 19:25 IST on the trading day itself", () => {
  const at = istAt("19:25");
  assert.equal(settleStart(DAY_21, istAt("19:24")), null);
  assert.equal(settleStart(DAY_21, at), at);
  assert.equal(settleStart(DAY_21, istAt("23:59")), at);
  // The next morning (the target still the day before until 15:45): no re-read.
  assert.equal(settleStart(DAY_18, istAt("09:00", "2026-12-21")), null);
  assert.equal(settleStart(DAY_21, istAt("16:15")), null);
});

test("seriesDue: unchecked series, indices without the day's bar until the day is finished, the evening re-read", () => {
  const stock = { key: "TCS.NS", benchmark: false };
  const index = { key: "^CNXIT", benchmark: true };
  const nifty = { key: INDEX_KEY, benchmark: true };
  const upToDate = { lastDay: DAY_21, checkedDay: DAY_21, updatedAt: new Date(istAt("16:16")) };
  const checkedBehind = { lastDay: DAY_18, checkedDay: DAY_21, updatedAt: new Date(istAt("15:46")) };
  const afternoon = { target: DAY_21, dayFinished: false, settleAt: null };
  const finished = { target: DAY_21, dayFinished: true, settleAt: null };
  const evening = { target: DAY_21, dayFinished: true, settleAt: istAt("19:25") };

  assert.equal(seriesDue(stock, { lastDay: DAY_18, checkedDay: DAY_18, updatedAt: null }, afternoon), true);
  assert.equal(seriesDue(stock, upToDate, afternoon), false);
  assert.equal(seriesDue(stock, undefined, afternoon), true);
  // Yahoo without the index's day's bar at 15:45: asked again until the day is finished.
  assert.equal(seriesDue(index, checkedBehind, afternoon), true);
  assert.equal(seriesDue(index, checkedBehind, finished), false);
  // A stock checked without the day's bar waits for the evening re-read.
  assert.equal(seriesDue(stock, checkedBehind, afternoon), false);
  // The Nifty 50 always, while it lacks the day's bar.
  assert.equal(seriesDue(nifty, checkedBehind, finished), true);
  // The evening re-read: everything not written since 19:25, once.
  assert.equal(seriesDue(stock, upToDate, evening), true);
  assert.equal(seriesDue(stock, checkedBehind, evening), true);
  assert.equal(seriesDue(stock, { ...upToDate, updatedAt: new Date(istAt("19:31")) }, evening), false);
  assert.equal(seriesDue(stock, upToDate, { ...afternoon, refetch: true }), true);
});
