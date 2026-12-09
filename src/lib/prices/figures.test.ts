import { test } from "node:test";
import assert from "node:assert/strict";
import { chartBars, daysBack, periodStarts, priceFigures } from "./figures";
import type { StoredBar } from "./bars";

const bar = (t: string, c: number, h?: number, l?: number): StoredBar => ({ t, o: null, h: h ?? null, l: l ?? null, c, v: null });
const near = (a: number | null, b: number) => a != null && Math.abs(a - b) < 1e-9;

// Weekday closes from `from` to `to`, rising by `step` a day from `c0`.
function weekdays(from: string, to: string, c0: number, step = 0): StoredBar[] {
  const out: StoredBar[] = [];
  let c = c0;
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += 86_400_000) {
    const d = new Date(t);
    if (d.getUTCDay() === 0 || d.getUTCDay() === 6) continue;
    out.push(bar(d.toISOString().slice(0, 10), c));
    c += step;
  }
  return out;
}

test("period starts: the Nifty's trading days the chart ranges and basket periods start on", () => {
  const nifty = weekdays("2021-01-01", "2026-12-08", 1).map((b) => b.t);
  const s = periodStarts("2026-12-08", nifty);
  // 1M: first trading day on or after 7 Nov 2026 (a Saturday) is Monday 9 Nov.
  assert.equal(s["1M"], "2026-11-09");
  // 1W: last on or before 1 Dec 2026; 3M: on or before 8 Sep 2026.
  assert.equal(s["1W"], "2026-12-01");
  assert.equal(s["3M"], "2026-09-08");
  // 1Y: first on or after 7 Dec 2025 (a Sunday) is Monday 8 Dec 2025, as the 1Y chart starts.
  assert.equal(s["1Y"], "2025-12-08");
  assert.equal(s.YTD, "2025-12-31");
  assert.equal(s["1D"], "2026-12-07");
  // 3Y: the range starts Mon 4 Dec 2023; the weekly chart's first close is that week's Friday, 8 Dec.
  assert.equal(s["3Y"], "2023-12-08");
  assert.ok(s["5Y"]! >= daysBack("2026-12-08", 1830) && new Date(`${s["5Y"]}T00:00:00Z`).getUTCDay() === 5);
  // Closes that start inside a span give no start for it.
  assert.equal(periodStarts("2026-12-08", nifty.filter((t) => t >= "2026-01-01"))["1Y"], null);
});

test("returns from the last close on or before each start; 3Y and 5Y as yearly rates", () => {
  const asOf = "2026-12-08";
  const bars = weekdays("2021-11-01", asOf, 100, 0.1);
  const starts = periodStarts(asOf, bars.map((b) => b.t));
  const f = priceFigures(bars, asOf, starts)!;
  const at = (day: string) => [...bars].reverse().find((b) => b.t <= day)!.c;
  const end = at(asOf);
  assert.equal(f.close, end);
  assert.equal(f.closeDay, asOf);
  assert.ok(near(f.ret["1D"], (end / at("2026-12-07") - 1) * 100));
  assert.ok(near(f.ret["1M"], (end / at("2026-11-09") - 1) * 100));
  assert.ok(near(f.ret.YTD, (end / at("2025-12-31") - 1) * 100));
  assert.ok(near(f.ret["1Y"], (end / at("2025-12-08") - 1) * 100));
  assert.ok(near(f.ret["3Y"], (Math.pow(end / at(starts["3Y"]!), 1 / 3) - 1) * 100));
  assert.ok(near(f.ret["5Y"], (Math.pow(end / at(starts["5Y"]!), 1 / 5) - 1) * 100));
});

test("a stock listed within a period has no figure for it (not its return since listing)", () => {
  const asOf = "2026-12-08";
  const bars = weekdays("2026-03-02", asOf, 50, 0.2);
  const f = priceFigures(bars, asOf, periodStarts(asOf, bars.map((b) => b.t)))!;
  assert.notEqual(f.ret["6M"], null);
  assert.equal(f.ret["1Y"], null);
  assert.equal(f.ret.YTD, null);
  assert.equal(f.ret["3Y"], null);
  // Its 52 weeks are the days it has.
  assert.equal(f.low52, 50);
});

test("a stopped series (last close over 6 days before the day) has no figures; a day's lag is fine", () => {
  const bars = weekdays("2025-01-01", "2026-11-27", 100);
  assert.equal(priceFigures(bars, "2026-12-08", periodStarts("2026-12-08", [])), null);
  const lagging = weekdays("2025-01-01", "2026-12-07", 100);
  const f = priceFigures(lagging, "2026-12-08", periodStarts("2026-12-08", ["2026-12-07", "2026-12-08"]))!;
  assert.equal(f.closeDay, "2026-12-07");
  // Its 1D base is the Nifty's previous day, 7 Dec, which is its own last close too: no move.
  assert.equal(f.ret["1D"], null);
});

test("52-week range: lowest low and highest high inside the 1Y range", () => {
  const asOf = "2026-12-08";
  // The 1Y range starts 7 Dec 2025: the bar of 6 Dec 2025 is outside it.
  const bars = [bar("2025-12-06", 10, 999, 1), bar("2025-12-08", 100, 120, 90), bar("2026-06-01", 150, 160, 140), bar(asOf, 130)];
  const f = priceFigures(bars, asOf, periodStarts(asOf, bars.map((b) => b.t)))!;
  assert.equal(f.low52, 90);
  assert.equal(f.high52, 160);
});

test("chartBars scales a demerger out (not for a Screener series) and cuts a restarted history", () => {
  const raw = [bar("2026-09-04", 728.25), bar("2026-09-07", 272.2)];
  assert.ok(Math.abs(chartBars("HEGAM", "HEGAM.NS", raw)[0].c - 728.25 * 0.3661) < 1e-9);
  assert.equal(chartBars("HEGAM", "screener", raw)[0].c, 728.25);
  const tmpv = [bar("2025-10-13", 600), bar("2025-10-14", 400)];
  assert.deepEqual(chartBars("TMPV", "TMPV.NS", tmpv).map((b) => b.t), ["2025-10-14"]);
});
