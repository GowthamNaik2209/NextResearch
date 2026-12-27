import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_LINE, personalPart, type PersonalInput } from "./personal";
import type { Bar } from "./tape";
import type { SizedFiling, Story } from "./types";

const D = "2026-12-07";
const bar = (day: string, close: number, high = close, low = close): Bar => ({ day, close, high, low, volume: 1000 });
const days = (n: number, from: string) => Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10));

/** `n` flat prior sessions at `level`, then a move to `prev`, then `close` on D. */
function series(level: number, prev: number, close: number, n = 260): Bar[] {
  const ds = days(n, "2026-01-01");
  return [...ds.map((d) => bar(d, level)), bar("2026-12-04", prev), bar(D, close)];
}

const filing = (o: Partial<SizedFiling>): SizedFiling => ({
  key: "k1", ticker: "AAA", companyName: "Alpha Ltd", slug: "aaa", sectorSlug: "autos", type: "order", subject: "Order win", summary: "", url: "https://x/f",
  filedAt: "2026-12-07T10:00:00+05:30", valueCr: null, sizePct: null, sizeBasis: null, premiumPct: null, relatedParty: false, sizeLine: null, lateOn: null, ...o,
});
const story = (o: Partial<Story>): Story => ({ headline: "Alpha wins order", source: "Mint", url: "https://x/s", publishedAt: "2026-12-07T09:00:00+05:30", ticker: "AAA", companyName: "Alpha Ltd", companySlug: "aaa", sectorSlug: "autos", score: 1, ...o });

const base = (o: Partial<PersonalInput> = {}): PersonalInput => ({
  day: D,
  marketDay: true,
  saved: [{ ticker: "AAA", slug: "aaa", name: "Alpha Ltd", priceAtAdd: 100 }],
  bars: new Map([["AAA", series(100, 100, 100)]]),
  signals: [],
  filings: [],
  late: { filings: [], headlines: [] },
  headlines: [],
  follows: [],
  baskets: [],
  ahead: [],
  ...o,
});

test("an empty watchlist gives the empty state", () => {
  const p = personalPart(base({ saved: [] }));
  assert.deepEqual(p, { empty: true, line: EMPTY_LINE });
  assert.match(EMPTY_LINE, /watchlist/);
});

test("stock rows carry close, day, month and since added", () => {
  const p = personalPart(base({ bars: new Map([["AAA", series(100, 100, 110)]]) }));
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.equal(p.stocks.length, 1);
  assert.equal(p.stocks[0].close, 110);
  assert.equal(p.stocks[0].dayPct, 10);
  assert.equal(p.stocks[0].monthPct, 10);
  assert.equal(p.stocks[0].sincePct, 10);
});

test("alert: 52-week high and low", () => {
  const hi = personalPart(base({ bars: new Map([["AAA", series(100, 100, 120)]]) }));
  const lo = personalPart(base({ bars: new Map([["AAA", series(100, 100, 80)]]) }));
  assert.ok(!hi.empty && !lo.empty);
  if (hi.empty || lo.empty) return;
  assert.ok(hi.alerts.map((a) => a.text).some((a) => /Alpha Ltd.*52-week high/.test(a)));
  assert.ok(lo.alerts.map((a) => a.text).some((a) => /Alpha Ltd.*52-week low/.test(a)));
});

test("alert: a since-added level crossed on the day", () => {
  // Added at 100; prev 108 (+8%), close 111 (+11%): crossed +10%.
  const p = personalPart(base({ bars: new Map([["AAA", series(100, 108, 111)]]) }));
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.ok(p.alerts.map((a) => a.text).some((a) => /\+10%.*since you added/.test(a)), p.alerts.map((a) => a.text).join("|"));
});

test("alert: a signal rule met on the day", () => {
  const p = personalPart(base({ signals: [{ rule: "Breakout", ticker: "AAA", kind: "entry", reason: "price above 50-day average" }] }));
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.ok(p.alerts.map((a) => a.text).some((a) => /Breakout/.test(a) && /Alpha Ltd/.test(a) && /entry/.test(a)));
});

test("alert: a filing on a saved stock, flagged after the bell when filed after 3:30 pm", () => {
  const p = personalPart(base({ filings: [filing({ key: "a", filedAt: "2026-12-07T18:12:00+05:30" }), filing({ key: "b", subject: "Board meeting", filedAt: "2026-12-07T11:00:00+05:30" }), filing({ key: "c", ticker: "ZZZ", companyName: "Other" })] }));
  assert.ok(!p.empty);
  if (p.empty) return;
  const after = p.alerts.map((a) => a.text).find((a) => /Order win/.test(a));
  const during = p.alerts.map((a) => a.text).find((a) => /Board meeting/.test(a));
  assert.match(after!, /after the bell/);
  assert.match(after!, /6:12 pm/);
  assert.ok(during && !/after the bell/.test(during));
  assert.ok(!p.alerts.map((a) => a.text).some((a) => /Other/.test(a)));
});

test("alert: a late filing and a late headline from the late block reach the personal section", () => {
  const p = personalPart(base({ late: { filings: [filing({ key: "late1", subject: "Order late", lateOn: "2026-12-06" })], headlines: [story({ url: "https://x/late", headline: "Alpha late news", publishedAt: "2026-12-06T23:30:00+05:30" })] } }));
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.ok(p.alerts.map((a) => a.text).some((a) => /Order late/.test(a) && /late/i.test(a)));
  assert.ok(p.alerts.map((a) => a.text).some((a) => /Alpha late news/.test(a)));
  assert.ok(p.news.some((n) => n.url === "https://x/late"));
});

test("alert links: a news or filing alert opens its story or filing; a price alert and a non-web address are not linked", () => {
  const p = personalPart(base({ bars: new Map([["AAA", series(90, 95, 100)]]), filings: [filing({ key: "f1" }), filing({ key: "f2", subject: "Bad link", url: "javascript:alert(1)" })], late: { filings: [], headlines: [story({ url: "https://x/late", headline: "Alpha late news" })] } }));
  assert.ok(!p.empty);
  if (p.empty) return;
  const by = (re: RegExp) => p.alerts.find((a) => re.test(a.text));
  assert.equal(by(/Order win/)?.url, "https://x/f");
  assert.equal(by(/Alpha late news/)?.url, "https://x/late");
  assert.equal(by(/Bad link/)?.url, undefined);
  for (const a of p.alerts) if (!/filed|in the news/.test(a.text)) assert.equal(a.url, undefined, a.text);
});

test("a big move with no news or filing says so; a 2% move does not", () => {
  const down = personalPart(base({ bars: new Map([["AAA", series(100, 100, 94.61)]]) }));
  const small = personalPart(base({ bars: new Map([["AAA", series(100, 100, 102)]]) }));
  assert.ok(!down.empty && !small.empty);
  if (down.empty || small.empty) return;
  assert.ok(down.alerts.map((a) => a.text).some((a) => a === "Alpha Ltd fell 5.4% with no news or filing on Mon 7 Dec"), down.alerts.map((a) => a.text).join("|"));
  assert.ok(!small.alerts.map((a) => a.text).some((a) => /no news or filing/.test(a)));
});

const alertsOf = (p: ReturnType<typeof personalPart>) => (p.empty ? [] : p.alerts.map((a) => a.text));

test("a 3% move with no news triggers; with a headline or filing it does not", () => {
  const up = new Map([["AAA", series(100, 100, 103.5)]]);
  assert.ok(alertsOf(personalPart(base({ bars: up }))).some((a) => /rose 3.5% with no news or filing/.test(a)));
  assert.ok(!alertsOf(personalPart(base({ bars: up, headlines: [story({})] }))).some((a) => /no news or filing/.test(a)));
  assert.ok(!alertsOf(personalPart(base({ bars: up, filings: [filing({})] }))).some((a) => /no news or filing/.test(a)));
});

test("news lists saved stocks' headlines only", () => {
  const p = personalPart(base({ headlines: [story({}), story({ url: "https://x/o", ticker: "ZZZ" })] }));
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.deepEqual(p.news.map((n) => n.url), ["https://x/s"]);
});

test("followed industries and baskets carry their day moves", () => {
  const p = personalPart(base({ follows: [{ slug: "autos", ret: 1.25 }, { slug: "itservices", ret: -0.5 }], baskets: [{ name: "My basket", ret: 0.8, week: 1.2, month: 3.4 }], basketsAsOf: D }));
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.deepEqual(p.industries, [{ slug: "autos", ret: 1.25 }, { slug: "itservices", ret: -0.5 }]);
  assert.deepEqual(p.baskets, [{ name: "My basket", ret: 0.8, week: 1.2, month: 3.4 }]);
});

test("a closed day: no day move for stocks, followed industries or baskets, so the last session's is never shown as the day's", () => {
  // Sunday 6 Dec: the last bar is Friday 4 Dec's, a 10% move on its own day.
  const bars = new Map([["AAA", [...series(100, 100, 100).slice(0, -2), bar("2026-12-03", 100), bar("2026-12-04", 110)]]]);
  const p = personalPart(base({ day: "2026-12-06", marketDay: false, bars, follows: [{ slug: "autos", ret: 1.25 }], baskets: [{ name: "My basket", ret: 0.8, week: null, month: null }] }));
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.equal(p.stocks[0].close, 110, "the last close still shows");
  assert.equal(p.stocks[0].dayPct, null);
  assert.deepEqual(p.industries, [{ slug: "autos", ret: null }]);
  assert.deepEqual(p.baskets, [{ name: "My basket", ret: null, week: null, month: null }]);
});

test("ahead: only saved stocks' dates, within the next 14 days, soonest first", () => {
  const edition = "2026-12-08";
  const p = personalPart(
    base({
      ahead: [
        { day: "2026-12-20", kind: "results", label: "Alpha Ltd results", ticker: "AAA", slug: "aaa" },
        { day: "2026-12-10", kind: "dividend", label: "Alpha Ltd ex-dividend", ticker: "AAA", slug: "aaa" },
        { day: "2026-12-30", kind: "results", label: "Alpha Ltd later", ticker: "AAA", slug: "aaa" },
        { day: "2026-12-12", kind: "results", label: "Other results", ticker: "ZZZ", slug: "zzz" },
        { day: "2026-12-11", kind: "market", label: "RBI policy", ticker: null, slug: null },
      ],
    }),
    edition,
  );
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.deepEqual(p.ahead.map((a) => a.day), ["2026-12-10", "2026-12-20"]);
});

test("a closed day: saved stocks show the last close, with no day-specific alerts", () => {
  const closedBars = [...days(260, "2026-01-01").map((d) => bar(d, 100)), bar("2026-12-04", 120)];
  const p = personalPart(base({ day: "2026-12-06", bars: new Map([["AAA", closedBars]]) }));
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.equal(p.stocks[0].close, 120);
  assert.deepEqual(p.alerts, []);
});

import { basketDayMove } from "./personal";

test("basketDayMove: held weights drift; equal start gives the value-weighted day move", () => {
  const ds = ["2026-11-20", "2026-12-04", D];
  const mk = (cs: number[]) => ds.map((d, i) => bar(d, cs[i]));
  const bars = new Map([["A", mk([100, 100, 110])], ["B", mk([100, 200, 200])]]);
  // Start equal (0.5 each): prev value = 0.5*1 + 0.5*2 = 1.5; day value = 0.5*1.1 + 0.5*2 = 1.55.
  const ret = basketDayMove(new Map([["A", 0.5], ["B", 0.5]]), bars, D);
  assert.equal(ret, 3.33);
});

test("basketDayMove: any stock missing the day or the previous session gives null, never a partial figure", () => {
  const ds = ["2026-11-20", "2026-12-04", D];
  const full = ds.map((d) => bar(d, 100));
  const noDay = full.slice(0, 2);
  const noPrev = [full[0], full[2]];
  const w = new Map([["A", 0.5], ["B", 0.5]]);
  assert.equal(basketDayMove(w, new Map([["A", full], ["B", noDay]]), D), null);
  assert.equal(basketDayMove(w, new Map([["A", full], ["B", noPrev]]), D), null);
  assert.equal(basketDayMove(w, new Map([["A", full]]), D), null);
  assert.equal(basketDayMove(new Map(), new Map(), D), null);
});

test("a zero previous close cannot produce NaN or Infinity", () => {
  const p = personalPart(base({ bars: new Map([["AAA", [bar("2026-12-04", 0), bar(D, 100)]]]) }));
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.equal(p.stocks[0].dayPct, null);
  assert.ok(p.alerts.map((a) => a.text).every((a) => !/NaN|Infinity/.test(a)));
});

import { basketPeriodReturns } from "./personal";
import { runBacktest, slackDaysFor } from "@/lib/baskets/backtest";
import { periodFigures } from "@/lib/baskets/periods";
import { onBenchWindow } from "@/lib/baskets/run";

// Sessions of the month to D (7 Dec): the index and both stocks trade on each. 30 Nov is the last close on or
// before 7 days back, so 1W runs from it; 9 Nov is the first close of the 31 days, so 1M runs from it.
const SESSIONS = ["2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30", "2026-12-03", "2026-12-04", D];
const on = (cs: number[], ds = SESSIONS) => ds.map((d, i) => bar(d, cs[i]));
const NIFTY = on([100, 101, 102, 103, 104, 105, 106]);
const eq = (t: string[]) => t.map((ticker) => ({ ticker, mcapCr: null as number | null }));

test("basketPeriodReturns: an equal-weight held basket's 1W and 1M, by hand and as the basket backtest's own steps give them", () => {
  const bars = new Map([["A", on([100, 100, 100, 110, 110, 110, 121])], ["B", on([200, 200, 200, 200, 200, 200, 200])]]);
  const got = basketPeriodReturns(eq(["A", "B"]), "equal", undefined, bars, NIFTY, D);
  // Bought 9 Nov at half each: value 1 then; 1.05 on 30 Nov (A +10%); 1.105 on D (A +21%).
  // 1M = 1.105 / 1 = +10.5%; 1W = 1.105 / 1.05 = +5.24%.
  assert.deepEqual(got, { week: 5.24, month: 10.5, asOf: D });
  // The basket page's route for the 1M range: stocks on the Nifty's window, bought and held, periods cut from it.
  const bench = NIFTY.map((b) => ({ t: b.day, c: b.close }));
  const cal = bench.map((p) => p.t);
  const input = ["A", "B"].map((t) => ({ ticker: t, weight: 1, points: onBenchWindow(bars.get(t)!.map((b) => ({ t: b.day, c: b.close })), cal, "1M") }));
  const bt = runBacktest(input, slackDaysFor("1M"));
  assert.equal(got.month, Math.round(periodFigures(bt.points, bench, "1M")!.ret * 100) / 100);
  assert.equal(got.week, Math.round(periodFigures(bt.points, bench, "1W")!.ret * 100) / 100);
});

test("basketPeriodReturns: market cap weights are the caps of the first day, custom weights the saved shares", () => {
  const bars = new Map([["A", on([100, 100, 100, 100, 100, 100, 200])], ["B", on([100, 100, 100, 100, 100, 100, 100])]]);
  // Today's caps 200 and 100; A doubled, so on day one both were 100: half each, +50% over the month.
  const mcap = basketPeriodReturns([{ ticker: "A", mcapCr: 200 }, { ticker: "B", mcapCr: 100 }], "mcap", undefined, bars, NIFTY, D);
  assert.equal(mcap.month, 50);
  // Custom 80/20: 0.8 * 2 + 0.2 * 1 = 1.8.
  const custom = basketPeriodReturns(eq(["A", "B"]), "custom", { A: 80, B: 20 }, bars, NIFTY, D);
  assert.equal(custom.month, 80);
  assert.equal(custom.week, 80);
});

test("basketPeriodReturns: on a closed day the returns run to the last session before it", () => {
  const sessions = SESSIONS.slice(0, 6); // to Fri 4 Dec
  const bars = new Map([["A", on([100, 100, 100, 100, 100, 120], sessions)]]);
  const got = basketPeriodReturns(eq(["A"]), "equal", undefined, bars, on([100, 101, 102, 103, 104, 105], sessions), "2026-12-06");
  assert.equal(got.asOf, "2026-12-04");
  assert.equal(got.month, 20);
  // 1W from the last close on or before 27 Nov (23 Nov).
  assert.equal(got.week, 20);
});

test("basketPeriodReturns: null when it cannot be told, never a partial basket's figure", () => {
  const full = on([100, 100, 100, 100, 100, 100, 110]);
  const none = { week: null, month: null };
  // No index closes: no window, no date.
  assert.deepEqual(basketPeriodReturns(eq(["A"]), "equal", undefined, new Map([["A", full]]), [], D), { ...none, asOf: null });
  // A stock with no closes, one listed inside the month, one that is not covered, an empty basket.
  assert.deepEqual(basketPeriodReturns(eq(["A", "B"]), "equal", undefined, new Map([["A", full]]), NIFTY, D), { ...none, asOf: D });
  assert.deepEqual(basketPeriodReturns(eq(["A", "B"]), "equal", undefined, new Map([["A", full], ["B", full.slice(4)]]), NIFTY, D), { ...none, asOf: D });
  assert.deepEqual(basketPeriodReturns([{ ticker: "A", mcapCr: null, known: false }], "equal", undefined, new Map([["A", full]]), NIFTY, D), { ...none, asOf: D });
  assert.deepEqual(basketPeriodReturns([], "equal", undefined, new Map(), NIFTY, D), { ...none, asOf: D });
});

test("baskets: a closed day keeps 1W and 1M with their date and drops the day move; an older edition is marked", () => {
  const baskets = [{ name: "My basket", ret: 1.5, week: 2.5, month: -4 }];
  const closed = personalPart(base({ day: "2026-12-06", marketDay: false, baskets, basketsAsOf: "2026-12-04", past: true }));
  assert.ok(!closed.empty);
  if (closed.empty) return;
  assert.deepEqual(closed.baskets, [{ name: "My basket", ret: null, week: 2.5, month: -4 }]);
  assert.equal(closed.basketsAsOf, "2026-12-04");
  assert.equal(closed.past, true);
  const open = personalPart(base({ baskets, basketsAsOf: D }));
  assert.ok(!open.empty);
  if (open.empty) return;
  assert.deepEqual(open.baskets, baskets);
  assert.equal(open.past, undefined);
  // A market day whose index close is not stored yet: the period returns wait, the day move stands.
  const short = personalPart(base({ baskets, basketsAsOf: "2026-12-04" }));
  assert.ok(!short.empty);
  if (short.empty) return;
  assert.deepEqual(short.baskets, [{ name: "My basket", ret: 1.5, week: null, month: null }]);
  assert.equal(short.basketsAsOf, null);
});
