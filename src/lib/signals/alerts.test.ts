import { test } from "node:test";
import assert from "node:assert/strict";
import { Metrics, dataGaps, type DailyBars } from "./compute";
import { closesToCheck, emailFor, oldestListed, stockMetOn } from "./alerts";
import type { Strategy } from "./strategy";

// Weekdays from Mon 6 Jan 2025, one bar per close.
function bars(closes: number[]): DailyBars {
  const t: string[] = [];
  for (let d = Date.UTC(2025, 0, 6); t.length < closes.length; d += 86_400_000) {
    const wd = new Date(d).getUTCDay();
    if (wd !== 0 && wd !== 6) t.push(new Date(d).toISOString().slice(0, 10));
  }
  return { t, o: closes, h: closes.map((c) => c * 1.01), l: closes.map((c) => c * 0.99), c: closes, v: closes.map(() => 1000) };
}
const metrics = (b: DailyBars) => new Metrics({ bars: b, nifty: b.c.map(() => 100), panel: null, gaps: dataGaps(b) });
const strat: Strategy = {
  entry: { all: true, conds: [{ m: "close", op: "above", v: 105 }] },
  exit: { all: false, conds: [{ m: "close", op: "below", v: 105 }] },
  stops: {},
  check: "d",
  cost: 0,
  range: "5Y",
};

test("closesToCheck: every close since the last check, at most five; the newest only when never checked", () => {
  const days = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-07"];
  assert.deepEqual(closesToCheck(days, "2026-12-04"), [4]);
  assert.deepEqual(closesToCheck(days, "2026-12-02"), [2, 3, 4]);
  assert.deepEqual(closesToCheck(days, "2026-12-07"), []);
  assert.deepEqual(closesToCheck(days, null), [4]);
  assert.deepEqual(closesToCheck(days, "2026-11-01", 2), [3, 4]);
});

test("missed close: an entry met on a night the check didn't run is still found, dated that close", () => {
  // Above 105 first on the second-last close; by the last close the backtest is in the trade, so the
  // last close alone has nothing to report.
  const mx = metrics(bars([100, 101, 102, 103, 104, 106, 110]));
  const t = mx.ctx.bars.t;
  const onlyLast = stockMetOn(mx, strat, 0, "ABC", [6]);
  assert.deepEqual(onlyLast, [{ day: t[6], met: [] }]);
  const both = stockMetOn(mx, strat, 0, "ABC", closesToCheck(t, t[4]));
  assert.deepEqual(both, [
    { day: t[5], met: [{ ticker: "ABC", kind: "entry", reason: "rule", price: 106 }] },
    { day: t[6], met: [] },
  ]);
});

const ev = (id: string, day: string, ticker: string) => ({
  id,
  day: new Date(`${day}T00:00:00Z`),
  ticker,
  kind: "entry",
  reason: "rule",
  price: 100,
  strategy: { userId: "u", scope: "stock", target: ticker, name: ticker, rules: strat as unknown, token: "tok", alerts: true, user: { email: "a@b.in" } },
});

test("alert email: the newest close's events first, a missed close's marked with its day, old backlog closed unlisted", () => {
  // Mon 7 Dec 2026 newest; Fri 4 Dec missed; 20 Nov is far older than five closes.
  assert.equal(oldestListed("2026-12-07"), "2026-12-01");
  const m = emailFor([ev("1", "2026-11-20", "OLD"), ev("2", "2026-12-04", "MISSED"), ev("3", "2026-12-07", "NEW")], "https://x.test")!;
  assert.equal(m.day, "2026-12-07");
  assert.deepEqual(m.ids, ["1", "2", "3"]);
  assert.match(m.mail.text, /NEW[\s\S]*MISSED/);
  assert.match(m.mail.text, /On the 4 Dec close\./);
  assert.doesNotMatch(m.mail.text, /OLD/);
});
