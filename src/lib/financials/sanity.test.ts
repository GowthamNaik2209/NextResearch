import { test } from "node:test";
import assert from "node:assert/strict";
import { compareRuns, MIN_COMPARED, type RatioRow } from "./sanity";

// A run of `n` companies with steady figures; `edit` changes company i's row.
const run = (n: number, edit: (i: number, r: RatioRow) => Partial<RatioRow> = () => ({})): RatioRow[] =>
  Array.from({ length: n }, (_, i) => {
    const r: RatioRow = { companyId: `c${i}`, price: 100 + i, marketCap: 1, pe: 20 + (i % 30), bookValue: 50 + i, roce: 15, roe: 12 };
    return { ...r, ...edit(i, r) };
  });

test("sanity: an ordinary day passes (small moves, a few blanks, one company's big jump)", () => {
  const prev = run(900, (i) => (i % 14 === 0 ? { pe: null } : {}));
  const next = run(900, (i, r) => ({ ...(i % 14 === 0 ? { pe: null } : {}), price: r.price! * 1.02, ...(i === 7 ? { pe: 300 } : {}), ...(i % 50 === 0 ? { roce: null } : {}) }));
  const v = compareRuns(next, prev);
  assert.equal(v.ok, true, v.reasons.join("; "));
  assert.ok(v.compared > 800);
});

test("sanity: a ratio gone blank for most companies is held", () => {
  const v = compareRuns(run(900, () => ({ roe: null })), run(900));
  assert.equal(v.ok, false);
  assert.match(v.reasons.join(), /roe blank for 100% of companies \(was 0%\)/);
});

test("sanity: a rise in blanks under 25 points passes; at 25 points it is held", () => {
  assert.equal(compareRuns(run(100, (i) => (i < 24 ? { bookValue: null } : {})), run(100)).ok, true);
  assert.equal(compareRuns(run(100, (i) => (i < 25 ? { bookValue: null } : {})), run(100)).ok, false);
});

test("sanity: more than half the companies moving a ratio over 3x is held; half or fewer passes", () => {
  const prev = run(200);
  const wrongCell = compareRuns(run(200, (i, r) => (i < 101 ? { pe: r.pe! * 10 } : {})), prev); // a wrong cell read as P/E
  assert.equal(wrongCell.ok, false);
  assert.match(wrongCell.reasons.join(), /pe moved over 3x/);
  // A sign flip or a fall counts both ways (|a| vs |b|).
  const falls = compareRuns(run(200, (i, r) => (i < 150 ? { roce: -r.roce! / 4 } : {})), prev);
  assert.equal(falls.ok, false);
  assert.equal(compareRuns(run(200, (i, r) => (i < 100 ? { pe: r.pe! * 10 } : {})), prev).ok, true);
  // Exactly 3x is not "over" 3x.
  assert.equal(compareRuns(run(200, (_, r) => ({ roe: r.roe! * 3 })), prev).ok, true);
});

test("sanity: too few companies to judge (a first run, a new table) always passes", () => {
  assert.equal(compareRuns(run(MIN_COMPARED - 1, () => ({ roe: null, pe: 1e6 })), run(900)).ok, true);
  assert.equal(compareRuns(run(900, () => ({ roe: null })), []).ok, true);
});
