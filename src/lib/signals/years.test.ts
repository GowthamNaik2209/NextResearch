import assert from "node:assert/strict";
import { test } from "node:test";
import { Metrics, dataGaps, type DailyBars } from "./compute";
import { runSignals } from "./engine";
import { PRESETS, type SignalRange } from "./strategy";
import { yearRows as rowsOf } from "./years";

/** The range each result ran over, for yearRows. */
const ranges = new WeakMap<object, SignalRange>();
/** Weekday closes ending 31 Dec 2026, `n` of them; `skip` leaves out the days between two dates. */
function result(range: SignalRange, n = 1500, skip?: [string, string]) {
  const t: string[] = [];
  for (let d = Date.UTC(2026, 11, 31); t.length < n; d -= 86_400_000) {
    const wd = new Date(d).getUTCDay();
    if (wd !== 0 && wd !== 6) t.unshift(new Date(d).toISOString().slice(0, 10));
  }
  if (skip) t.splice(0, t.length, ...t.filter((d) => d <= skip[0] || d >= skip[1]));
  const c = t.map((_, i) => 100 + i / 20 + 12 * Math.sin(i / 9));
  const bars: DailyBars = { t, c, o: c, h: c, l: c, v: c.map(() => 1000) };
  const r = runSignals(new Metrics({ bars, nifty: c.map((_, i) => 100 + i / 10), panel: null, panelAsked: true, gaps: dataGaps(bars) }), { ...PRESETS[0].strategy, range }, 0)!;
  ranges.set(r, range);
  return r;
}
const yearRows = (r: ReturnType<typeof result>, found: string) => rowsOf(r, found, ranges.get(r)!);
const kinds = (r: ReturnType<typeof rowsOf>) => r?.rows.map((x) => x.kind);
const FOUND = "2026-12-31";

test("one row a year, newest first, the searched year marked; a 1Y range has nothing to split", () => {
  assert.equal(yearRows(result("1Y"), FOUND), null);
  assert.deepEqual(kinds(yearRows(result("2Y"), FOUND)), ["searched", "earlier"]);
  assert.deepEqual(kinds(yearRows(result("3Y"), FOUND)), ["searched", "earlier", "earlier"]);
  assert.deepEqual(kinds(yearRows(result("5Y"), FOUND)), ["searched", "earlier", "earlier", "earlier", "earlier"]);
  const two = yearRows(result("2Y"), FOUND)!;
  assert.equal(two.rows[0].from, "2025-12-30");
  assert.equal(two.rows[0].to, FOUND);
});

test("the years join up, multiply to the total and hold every trade once", () => {
  for (const [range, found] of [["2Y", FOUND], ["5Y", FOUND], ["5Y", "2026-09-30"], ["5Y", "2024-06-14"], ["1Y", "2026-09-30"]] as const) {
    const r = result(range);
    const y = yearRows(r, found)!;
    const old = [...y.rows].reverse();
    old.forEach((x, i) => i && assert.equal(x.from, old[i - 1].to));
    assert.equal(old[0].from, r.from);
    assert.equal(y.rows[0].to, r.to);
    for (const k of ["rules", "hold", "nifty"] as const) {
      const product = y.rows.reduce((p, x) => p * (1 + x[k]! / 100), 1);
      assert.ok(Math.abs(product - (1 + y.total[k]! / 100)) < 1e-9, `${range} ${k}`);
    }
    assert.ok(Math.abs(y.total.rules - (r.curve.at(-1)!.rules - 100)) < 1e-9);
    assert.ok(r.trades.length > 0);
    assert.equal(y.rows.reduce((n, x) => n + x.trades, 0), r.trades.length);
    assert.equal(y.total.trades, r.trades.length);
  }
});

test("closes after the search get rows of their own, split by year once there is more than one", () => {
  const y = yearRows(result("2Y"), "2026-09-30")!;
  assert.deepEqual(kinds(y), ["since", "searched", "earlier"]);
  assert.equal(y.rows[0].from, "2026-09-30");
  assert.equal(y.rows[1].from, "2025-09-29");
  assert.deepEqual(kinds(yearRows(result("5Y"), "2025-06-30"))!.slice(0, 3), ["since", "since", "searched"]);
  // A search that ended on a day without a close runs to the last close before it.
  assert.equal(yearRows(result("2Y"), "2026-10-03")!.rows[1].to, "2026-10-02");
});

test("a range that opens inside the searched year says so, and one wholly after it has no searched row", () => {
  assert.deepEqual(kinds(yearRows(result("1Y"), "2026-09-30")), ["since", "part"]);
  assert.deepEqual(kinds(yearRows(result("2Y"), "2024-06-28")), ["since", "since"]);
  assert.equal(yearRows(result("1Y"), "2024-06-28"), null);
});

test("a newly listed stock has a shorter first row, and none when its year is all it has", () => {
  const y = yearRows(result("5Y", 400), FOUND)!;
  assert.deepEqual(kinds(y), ["searched", "earlier"]);
  assert.ok(Date.parse(y.rows[1].to) - Date.parse(y.rows[1].from) < 250 * 86_400_000);
  assert.equal(yearRows(result("5Y", 200), FOUND), null);
});

test("a gap of over a year in the prices ends the split instead of looping", () => {
  const r = result("5Y", 1500, ["2024-03-01", "2025-05-02"]);
  const y = yearRows(r, FOUND)!;
  assert.equal(y.rows.at(-1)!.from, r.from);
  const product = y.rows.reduce((p, x) => p * (1 + x.rules / 100), 1);
  assert.ok(Math.abs(product - (1 + y.total.rules / 100)) < 1e-9);
});

test("a few days beside the searched year are no reason for a table", () => {
  // Searched the day before, at 1Y; then with a real year before it, where the day keeps its row.
  assert.equal(yearRows(result("1Y"), "2026-12-30"), null);
  assert.deepEqual(kinds(yearRows(result("2Y"), "2026-12-30")), ["since", "searched", "earlier"]);
  // Listed a few days before the searched year.
  assert.equal(yearRows(result("5Y", 268), FOUND), null);
});

test("a stock listed during the searched year keeps the whole of it, whatever the range", () => {
  const r = result("5Y", 218);
  assert.deepEqual(kinds(yearRows(r, "2026-09-30")), ["since", "searched"]);
});
