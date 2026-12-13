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
  const p = personalPart(base({ follows: [{ slug: "autos", ret: 1.25 }, { slug: "itservices", ret: -0.5 }], baskets: [{ name: "My basket", ret: 0.8 }] }));
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.deepEqual(p.industries, [{ slug: "autos", ret: 1.25 }, { slug: "itservices", ret: -0.5 }]);
  assert.deepEqual(p.baskets, [{ name: "My basket", ret: 0.8 }]);
});

test("a closed day: no day move for stocks, followed industries or baskets, so the last session's is never shown as the day's", () => {
  // Sunday 6 Dec: the last bar is Friday 4 Dec's, a 10% move on its own day.
  const bars = new Map([["AAA", [...series(100, 100, 100).slice(0, -2), bar("2026-12-03", 100), bar("2026-12-04", 110)]]]);
  const p = personalPart(base({ day: "2026-12-06", marketDay: false, bars, follows: [{ slug: "autos", ret: 1.25 }], baskets: [{ name: "My basket", ret: 0.8 }] }));
  assert.ok(!p.empty);
  if (p.empty) return;
  assert.equal(p.stocks[0].close, 110, "the last close still shows");
  assert.equal(p.stocks[0].dayPct, null);
  assert.deepEqual(p.industries, [{ slug: "autos", ret: null }]);
  assert.deepEqual(p.baskets, [{ name: "My basket", ret: null }]);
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
