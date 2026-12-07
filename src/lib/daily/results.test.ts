import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseQuarters } from "@/lib/live/screener-company";
import { isReported, resultRow } from "./results";
import { listIpos } from "@/lib/ipo-content";
import { parseDay } from "@/lib/ipo-content/status";
import { ipoItemsFrom, parseBoardMeetings, parseCorporateActions, windowAhead } from "./calendar";

const fixture = (n: string) => readFileSync(new URL(`./__fixtures__/${n}`, import.meta.url), "utf8");
const MOVE = { companyName: "Intellect Design Arena", slug: "intellect", stockPct: 3.2, volumeMultiple: 2.4 };

test("Screener's quarterly table is parsed, oldest first", () => {
  const q = parseQuarters(fixture("screener-intellect-quarters.html"))!;
  assert.equal(q.quarters.length, 13);
  assert.equal(q.quarters[0], "Sep 2023");
  assert.equal(q.quarters.at(-1), "Sep 2026");
  assert.equal(q.sales.at(-1), 847);
  assert.equal(q.sales.at(-5), 758);
  assert.equal(q.opm.at(-1), 20);
  assert.equal(q.netProfit.at(-1), 104);
  assert.equal(q.sales.length, q.quarters.length);
  assert.equal(parseQuarters("<html></html>"), null);
});

test("resultRow compares the latest quarter with the same quarter a year earlier", () => {
  const row = resultRow(parseQuarters(fixture("screener-intellect-quarters.html")), "INTELLECT", { ...MOVE, expectedQuarter: "Sep 2026" });
  assert.deepEqual(row, {
    ticker: "INTELLECT", companyName: "Intellect Design Arena", slug: "intellect", quarter: "Sep 2026",
    revenue: 847, revenueYoyPct: 11.7, opMarginPct: 20, opMarginYoyPts: 0, netProfit: 104, netProfitYoyPct: 2.0,
    stockPct: 3.2, volumeMultiple: 2.4, lateOn: null, figuresReady: true,
  });
});

test("a quarter Screener has not reached, or no table, is not ready", () => {
  const q = parseQuarters(fixture("screener-intellect-quarters.html"));
  const stale = resultRow(q, "INTELLECT", { ...MOVE, expectedQuarter: "Dec 2026" });
  assert.equal(stale.figuresReady, false);
  assert.equal(stale.revenue, null);
  assert.equal(stale.stockPct, 3.2);
  assert.equal(resultRow(null, "INTELLECT", MOVE).figuresReady, false);
});

test("growth off a loss is not a percentage, and a short history has no year-ago", () => {
  const short = resultRow({ quarters: ["Jun 2026", "Sep 2026"], sales: [100, 120], opm: [10, 12], netProfit: [-5, 8] }, "X", MOVE);
  assert.equal(short.figuresReady, true);
  assert.equal(short.revenue, 120);
  assert.equal(short.revenueYoyPct, null);
  const loss = resultRow({ quarters: ["Sep 2025", "Dec 2025", "Mar 2026", "Jun 2026", "Sep 2026"], sales: [1, 1, 1, 1, 2], opm: [5, 0, 0, 0, 8], netProfit: [-4, 0, 0, 0, 3] }, "X", MOVE);
  assert.equal(loss.netProfitYoyPct, null);
  assert.equal(loss.opMarginYoyPts, 3);
  assert.equal(loss.revenueYoyPct, 100);
});

test("the year-ago quarter is matched by its label, not by position: a gap in Screener's quarters is no year-ago", () => {
  // Dec 2025 is missing, so four columns back is Jun 2025, not Sep 2025.
  const gapped = { quarters: ["Jun 2025", "Sep 2025", "Mar 2026", "Jun 2026", "Sep 2026"], sales: [50, 100, 1, 1, 120], opm: [5, 10, 0, 0, 12], netProfit: [5, 10, 0, 0, 15] };
  const row = resultRow(gapped, "X", { ...MOVE, expectedQuarter: "Sep 2026" });
  assert.equal(row.revenueYoyPct, 20);
  assert.equal(row.opMarginYoyPts, 2);
  assert.equal(row.netProfitYoyPct, 50);
  // Sep 2025 absent altogether: no year-ago, so no YoY, even with four columns before it.
  const missing = resultRow({ quarters: ["Jun 2025", "Dec 2025", "Mar 2026", "Jun 2026", "Sep 2026"], sales: [50, 1, 1, 1, 120], opm: [5, 0, 0, 0, 12], netProfit: [5, 0, 0, 0, 15] }, "X", MOVE);
  assert.equal(missing.figuresReady, true);
  assert.equal(missing.revenue, 120);
  assert.equal(missing.revenueYoyPct, null);
  assert.equal(missing.opMarginYoyPts, null);
  assert.equal(missing.netProfitYoyPct, null);
  // A label that is not "Mon YYYY" has no year-ago either.
  assert.equal(resultRow({ quarters: ["a", "b", "c", "d", "e"], sales: [1, 1, 1, 1, 2], opm: [1, 1, 1, 1, 1], netProfit: [1, 1, 1, 1, 2] }, "X", MOVE).revenueYoyPct, null);
});

test("clarification requests and resubmissions are not reported results", () => {
  assert.equal(isReported({ type: "results", subject: "Integrated Filing- Financial", summary: "Results for the quarter ended Sep 30, 2026" }), true);
  assert.equal(isReported({ type: "results", subject: "Clarification - Financial Results", summary: "" }), false);
  assert.equal(isReported({ type: "results", subject: "Integrated Filing- Financial", summary: "The company has resubmitted the filing with corrections" }), false);
  assert.equal(isReported({ type: "orders", subject: "Agreements", summary: "" }), false);
});

test("ex-dividend and record dates are kept for covered companies only", () => {
  const json = JSON.parse(fixture("nse-corporate-actions.json"));
  assert.deepEqual(parseCorporateActions(json, new Set(["PATANJALI"])), [
    { day: "2026-12-11", kind: "dividend", label: "Patanjali Foods ex-dividend", ticker: "PATANJALI", slug: null },
  ]);
  assert.deepEqual(parseCorporateActions(json, new Set(["KAPSTON"])), []); // a split is not a dividend
  assert.deepEqual(parseCorporateActions(json, new Set()), []);
  assert.equal(parseCorporateActions(json).length, 2); // STEELCITY and PATANJALI
  const apart = parseCorporateActions([{ symbol: "AB", comp: "Ab Limited", subject: "Final Dividend - Rs 2", exDate: "12-Dec-2026", recDate: "13-Dec-2026" }], new Set(["AB"]));
  assert.deepEqual(apart.map((i) => [i.day, i.kind, i.label]), [["2026-12-12", "dividend", "Ab ex-dividend"], ["2026-12-13", "record", "Ab record date"]]);
});

test("board meetings are kept when they are to consider financial results", () => {
  const json = JSON.parse(fixture("nse-board-meetings.json"));
  const got = parseBoardMeetings(json, new Set(["CRYSTALCP", "VIKASLIFE", "CUBEINVIT"]));
  assert.deepEqual(windowAhead(got, "2026-12-07", 7).map((i) => [i.day, i.ticker]), [["2026-12-08", "CRYSTALCP"], ["2026-12-10", "VIKASLIFE"]]);
  assert.ok(got.every((i) => i.kind === "results" && i.label.endsWith(" results")));
  assert.deepEqual(parseBoardMeetings(json, new Set(["CUBEINVIT"])), []);
  assert.equal(parseBoardMeetings(json).length, 2);
  assert.deepEqual(parseBoardMeetings({ error: true }), []);
});

test("the week keeps [from, from+7) and sorts by day", () => {
  const mk = (day: string) => ({ day, kind: "market" as const, label: day, ticker: null, slug: null });
  const got = windowAhead([mk("2026-12-14"), mk("2026-12-13"), mk("2026-12-06"), mk("2026-12-07"), mk("2026-12-09")], "2026-12-07", 7);
  assert.deepEqual(got.map((i) => i.day), ["2026-12-07", "2026-12-09", "2026-12-13"]);
});

test("an IPO timeline event worded 'Issue open;' still gives an opens item", () => {
  const items = ipoItemsFrom([{ name: "Acme", slug: "acme", timeline: [{ date: "9 Dec 2026", event: "Issue open; subscribed ~4.9x" }, { date: "Dec 2026", event: "Issue closes" }] }]);
  assert.deepEqual(items, [{ day: "2026-12-09", kind: "ipo", label: "Acme IPO opens", ticker: null, slug: "acme" }]);
});

test("every dated open, close and listing event of every real deck becomes one item of its kind", () => {
  const kinds: [RegExp, string][] = [[/^issue open/i, "opens"], [/^issue close/i, "closes"], [/^(listing|listed)/i, "lists"]];
  for (const deck of listIpos()) {
    const expected = deck.timeline.flatMap((t) => {
      const kind = kinds.find(([re]) => re.test(t.event))?.[1];
      const at = parseDay(t.date);
      return kind && at != null ? [`${new Date(at).toISOString().slice(0, 10)} ${deck.name} IPO ${kind}`] : [];
    });
    const got = ipoItemsFrom([deck]).map((i) => `${i.day} ${i.label}`);
    assert.deepEqual(got, expected, deck.slug);
  }
});
