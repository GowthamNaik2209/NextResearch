import { test } from "node:test";
import assert from "node:assert/strict";
import { breadth, parseBhavcopy } from "./bhavcopy";
import { summaryLine } from "./highlights";
import { pickHeadlines } from "./headlines";
import { stockEvents } from "./events";
import { keyDates } from "./key-dates";
import { crossedLevel, dealLine, watchBrief } from "./watchlist";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { briefSubject, mergedDates, overnightRows, renderBriefEmail, teaserEmail, teaserSubject } from "./email";
import { briefFlows } from "./market";
import { briefKey, coveredCloses, isSendable, isTeaserBrief, storedEdition, teaserData, teaserEdition, teaserProblem, watchCounts } from "./run";
import { publishAtFor } from "@/lib/daily/dates";
import type { EditionData, EditionRow, GlobalRow } from "@/lib/daily/types";
import type { MarketBrief } from "./types";

const BHAV = `SYMBOL, SERIES, DATE1, PREV_CLOSE, OPEN_PRICE, HIGH_PRICE, LOW_PRICE, LAST_PRICE, CLOSE_PRICE, AVG_PRICE, TTL_TRD_QNTY, TURNOVER_LACS, NO_OF_TRADES, DELIV_QTY, DELIV_PER
TATAPOWER, EQ, 05-Nov-2026, 425.90, 426.00, 455.00, 425.00, 452.00, 452.30, 448.00, 9000000, 40320.00, 90000, 1, 1
ZOMATO, EQ, 05-Nov-2026, 251.70, 250.00, 252.00, 236.00, 238.00, 238.10, 240.00, 8000000, 19200.00, 80000, 1, 1
TINYCO, EQ, 05-Nov-2026, 10.00, 10.00, 12.00, 10.00, 12.00, 12.00, 11.00, 1000, 0.11, 10, 1, 1
HDFCBANK, EQ, 05-Nov-2026, 1718.00, 1720.00, 1745.00, 1715.00, 1742.00, 1742.00, 1735.00, 5000000, 8675.00, 70000, 1, 1
FLATCO, BE, 05-Nov-2026, 50.00, 50.00, 50.00, 50.00, 50.00, 50.00, 50.00, 100, 0.05, 1, 1, 1
GSEC, GS, 05-Nov-2026, 100.00, 100.00, 100.00, 100.00, 101.00, 101.00, 100.00, 100, 0.10, 1, 1, 1
`;
test("the bhavcopy parses NSE's spaced cells and drops rows without prices", () => {
  const rows = parseBhavcopy(BHAV);
  assert.equal(rows.length, 6);
  assert.deepEqual(rows[0], { symbol: "TATAPOWER", series: "EQ", prevClose: 425.9, close: 452.3, turnoverLacs: 40320 });
  assert.deepEqual(parseBhavcopy("nonsense\n1,2,3"), []);
});

test("a bhavcopy for another day is not that day's: NSE serves Friday's file under a weekend date", () => {
  assert.equal(parseBhavcopy(BHAV, "2026-11-05").length, 6);
  assert.deepEqual(parseBhavcopy(BHAV, "2026-11-08"), []);
});

test("breadth counts EQ and BE stocks only", () => {
  assert.deepEqual(breadth(parseBhavcopy(BHAV)), { up: 3, down: 1, flat: 1 });
});

const MARKET: MarketBrief = {
  day: "2026-11-05",
  indices: [
    { name: "Nifty 50", close: 24318.4, change: 142.6, pct: 0.59 },
    { name: "Sensex", close: 79942.1, change: 431.8, pct: 0.54 },
  ],
  flows: { day: "2026-11-05", fiiNetCr: 2140, diiNetCr: -615, fiiMonthCr: 12450, diiMonthCr: 8920 },
  breadth: { up: 1820, down: 1240, flat: 60 },
  themes: [
    { slug: "grid", name: "Grid capex", kind: "Policy", ret: 3.4 },
    { slug: "power", name: "Power", kind: "Industry", ret: 2.8 },
  ],
  headlines: [{ headline: "Sensex jumps <1,700> points", source: "Mint", url: "https://news.example/a?x=1&y=2" }],
  ipos: [{ slug: "phonepe", name: "PhonePe", label: "Opens 9 Nov", size: "₹12,000 Cr" }],
  keyDates: [
    { day: "2026-11-12", what: "India CPI inflation (Oct)" },
    { day: "2026-11-30", what: "India GDP, Jul–Sep quarter" },
  ],
  summary: "",
};

test("the summary is one line: the indices, breadth and the best theme on NextResearch", () => {
  assert.equal(
    summaryLine(MARKET),
    "Nifty 50 +0.59% at 24,318, Sensex +0.54% at 79,942; 1,820 stocks rose and 1,240 fell. Best theme on NextResearch: Grid capex, +3.4%.",
  );
  assert.equal(summaryLine({ indices: [], breadth: null, themes: [] }), "");
  assert.equal(summaryLine({ indices: [], breadth: null, themes: MARKET.themes }), "Best theme on NextResearch: Grid capex, +3.4%.");
});

test("headlines: newest first, one per story", () => {
  const h = (headline: string, ts: number) => ({ headline, source: "S", url: `https://n/${ts}`, ts });
  const picked = pickHeadlines([
    h("Why is Sensex up 1,700 points? 3 reasons behind stock market rally today", 5),
    h("Sensex up 1,700 points: 3 reasons behind today's stock market rally", 4),
    h("Nifty beats all of Asia on foreign flows and earnings", 3),
    h("Investors gain Rs 6 lakh crore as Dalal Street cheers US midterms", 2),
    h("Gift Nifty signals gap-up start", 1),
  ]);
  assert.deepEqual(
    picked.map((p) => p.headline),
    ["Why is Sensex up 1,700 points? 3 reasons behind stock market rally today", "Nifty beats all of Asia on foreign flows and earnings", "Investors gain Rs 6 lakh crore as Dalal Street cheers US midterms"],
  );
});

test("key dates: data releases only (no F&O expiries); CPI on the 12th, GDP at the end of Nov, auto sales on the 1st", () => {
  assert.deepEqual(keyDates("2026-11-06"), [{ day: "2026-11-12", what: "India CPI inflation (Oct)" }]);
  assert.deepEqual(keyDates("2026-11-23", { horizonDays: 8 }), [
    { day: "2026-11-30", what: "India GDP, Jul–Sep quarter" },
    { day: "2026-12-01", what: "Monthly auto sales" },
  ]);
});

test("watchlist dates: confirmed results and ex-dividend in the next two weeks, merged ahead of market dates", () => {
  const cals = new Map([
    ["BHARTIARTL", { results: "2026-11-06", exDividend: "2026-09-01" }],
    ["KAYNES", { results: null, exDividend: "2026-11-18" }],
    ["LATE", { results: "2026-12-30", exDividend: null }],
  ]);
  const saved = [
    { ticker: "BHARTIARTL", name: "Bharti Airtel" },
    { ticker: "KAYNES", name: "Kaynes Technology" },
    { ticker: "LATE", name: "Late Co" },
    { ticker: "NONE", name: "No Calendar" },
  ];
  const events = stockEvents(saved, cals, "2026-11-06");
  assert.deepEqual(events, [
    { day: "2026-11-06", what: "Bharti Airtel results" },
    { day: "2026-11-18", what: "Kaynes Technology ex-dividend" },
  ]);
  assert.deepEqual(
    mergedDates(MARKET, { items: [], deals: [], events }).map((d) => [d.day, d.mine]),
    [
      ["2026-11-06", true],
      ["2026-11-12", false],
      ["2026-11-18", true],
      ["2026-11-30", false],
    ],
  );
});

test("FII and DII: the day's net and the month to date", () => {
  const d = (day: string, fii: number, dii: number) => ({ day: new Date(`${day}T00:00:00Z`), fiiNetCr: fii, diiNetCr: dii });
  assert.deepEqual(briefFlows([d("2026-10-30", -100, 50), d("2026-11-02", 10, 100), d("2026-11-03", 20, -30), d("2026-11-04", 30, 5)]), {
    day: "2026-11-04",
    fiiNetCr: 30,
    diiNetCr: 5,
    fiiMonthCr: 60,
    diiMonthCr: 75,
  });
  assert.equal(briefFlows([]), null);
});

test("since-added milestones: the biggest level crossed that day, up or down", () => {
  assert.equal(crossedLevel(8, 12), 10);
  assert.equal(crossedLevel(9, 30), 25);
  assert.equal(crossedLevel(12, 14), undefined);
  assert.equal(crossedLevel(-8, -27), -25);
  assert.equal(crossedLevel(30, 20), undefined);
});

test("the watchlist part: day and since-added moves, biggest move first, the day's deals", () => {
  const closes = new Map([
    ["TATAPOWER", { close: 452.3, prev: 425.9 }],
    ["HDFCBANK", { close: 1742, prev: 1718 }],
  ]);
  const deal = { day: new Date("2026-11-05T00:00:00Z"), kind: "BULK" as const, ticker: "TATAPOWER", client: "SBI Mutual Fund", party: "DII" as const, side: "BUY" as const, quantity: 12_000_000, price: 449.8, valueCr: 53.98 };
  const old = { ...deal, day: new Date("2026-11-04T00:00:00Z") };
  const w = watchBrief(
    [
      { ticker: "HDFCBANK", name: "HDFC Bank", priceAtAdd: 0 },
      { ticker: "TATAPOWER", name: "Tata Power", priceAtAdd: 400 },
      { ticker: "NOBARS", name: "No Bars", priceAtAdd: 10 },
    ],
    closes,
    [deal, old],
    "2026-11-05",
  );
  assert.deepEqual(
    w.items.map((i) => [i.ticker, i.dayPct, i.sincePct, i.milestone]),
    [
      ["TATAPOWER", 6.2, 13.08, 10],
      ["HDFCBANK", 1.4, null, undefined],
    ],
  );
  assert.deepEqual(w.deals, [{ ticker: "TATAPOWER", name: "Tata Power", text: "SBI Mutual Fund bought 1.2 cr shares at ₹449.80 (₹54 cr)" }]);
  assert.equal(dealLine({ client: "X Fund", side: "SELL", quantity: 250_000, price: 10, valueCr: 0.25 }), "X Fund sold 2.5 lakh shares at ₹10.00 (₹0 cr)");
});

test("the subject leads with the Nifty and FIIs, and names a watchlist stock that moved 1% or more", () => {
  const item = { ticker: "TATAPOWER", slug: "tatapower", name: "Tata Power", close: 452.3, dayPct: 6.2, sincePct: 13.1 };
  assert.equal(briefSubject(MARKET, { items: [item], deals: [], events: [] }), "Nifty +0.6%, FIIs buy ₹2,140 Cr · Tata Power +6.2% in your watchlist");
  assert.equal(briefSubject(MARKET, { items: [{ ...item, dayPct: 0.4 }], deals: [], events: [] }), "Nifty +0.6%, FIIs buy ₹2,140 Cr");
  assert.equal(briefSubject({ ...MARKET, indices: [], flows: null }, null), "Market brief for Thu 5 Nov");
});

test("the email escapes names, links each stock and carries the unsubscribe link in HTML and text", () => {
  const item = { ticker: "M&M", slug: "m-m", name: "Mahindra & <Mahindra>", close: 3100, dayPct: -2, sincePct: 5, milestone: 25 };
  const e = renderBriefEmail(
    { ...MARKET, summary: "Up <day>." },
    { items: [item], deals: [], events: [{ day: "2026-11-06", what: "M&M results" }] },
    { site: "https://x.test", unsubscribe: "https://x.test/brief/unsubscribe?t=abc" },
    "2026-11-06",
  );
  assert.match(e.html, /Mahindra &amp; &lt;Mahindra&gt;/);
  assert.match(e.html, /Up &lt;day&gt;\./);
  assert.match(e.html, /href="https:\/\/news\.example\/a\?x=1&amp;y=2"[^>]*>Sensex jumps &lt;1,700&gt; points<\/a>/);
  assert.match(e.html, /Best-performing themes on NextResearch</);
  // FII and DII: the day's net and the month to date only, no buying/selling streak.
  assert.match(e.html, /Nov \+₹12,450 Cr/);
  assert.match(e.html, /Nov \+₹8,920 Cr/);
  assert.doesNotMatch(e.html, /Buying|Selling|days in a row/);
  assert.match(e.text, /FII net \(cash\): \+₹2,140 Cr \(Nov month to date \+₹12,450 Cr\)/);
  assert.match(e.html, /href="https:\/\/x\.test\/baskets\/industry\/grid"/);
  assert.match(e.html, /M&amp;M results<\/div><div[^>]*><span[^>]*>Your watchlist<\/span>/);
  assert.doesNotMatch(e.html, /worst|expiry/i);
  assert.match(e.html, /href="https:\/\/x\.test\/company\/m-m"/);
  assert.match(e.html, /href="https:\/\/x\.test\/brief\/unsubscribe\?t=abc"/);
  assert.match(e.html, /crossed \+25%/);
  // The tiles, themes, watchlist, key dates and IPOs are fixed-layout tables: nothing can push the email wider than the screen.
  assert.equal((e.html.match(/<table[^>]*table-layout:fixed/g) ?? []).length, 5);
  assert.match(e.html, /Fri 6 Nov 2026/);
  assert.match(e.html, /Close on Thu 5 Nov/);
  assert.match(e.text, /Unsubscribe: https:\/\/x\.test\/brief\/unsubscribe\?t=abc/);
  assert.match(e.text, /Mahindra & <Mahindra>: −2\.0% \/ \+5\.0% \(crossed \+25%\)/);
  assert.doesNotMatch(e.html, /undefined|NaN/);
  assert.match(e.html, /Unsubscribe<\/a> · Not investment advice/);
  assert.doesNotMatch(e.html, /You get this|Change email settings/);
});

test("undated IPOs are titled as the pipeline", () => {
  const links = { site: "https://x.test", unsubscribe: "https://x.test/u" };
  assert.match(renderBriefEmail({ ...MARKET, iposDated: false }, null, links, "2026-11-06").html, /IPO pipeline \(approved, not yet dated\)/);
  assert.match(renderBriefEmail({ ...MARKET, iposDated: true }, null, links, "2026-11-06").html, /Upcoming IPOs/);
});

// ---------------------------------------------------------------- the Daily teaser

type Fixture = { editionDate: string; covers: string; marketDay: boolean; data: EditionData };
const edition = (covers: string): EditionRow => {
  const f: Fixture = JSON.parse(readFileSync(join(process.cwd(), "src/lib/daily/__fixtures__", `edition-${covers}.json`), "utf8"));
  return { covers: f.covers, editionDate: f.editionDate, publishAt: publishAtFor(f.editionDate), marketDay: f.marketDay, spotlight: null, data: f.data, notes: [] };
};
const OPEN = edition("2026-12-07"); // Tue 8 Dec, covering Monday's session
const CLOSED = edition("2026-12-06"); // Mon 7 Dec, covering Sunday (last close Friday 4 Dec)
const LINKS = { site: "https://x.test", unsubscribe: "https://x.test/brief/unsubscribe?t=abc" };
const us = (key: string, label: string, value: number, change: number, day: string): GlobalRow => ({ key, label, value, change, day, unit: "" });
// The S&P 500 finished Monday's session after the edition was built; the Nasdaq row is still Friday's (shown in the edition already).
const US_ROWS = [us("sp500", "S&P 500", 7350.4, 0.73, "2026-12-07"), us("nasdaq", "Nasdaq", 24187, -2.4, "2026-12-04")];

test("teaser subject: the edition's lead, then its top after-the-bell item", () => {
  assert.equal(
    teaserSubject(OPEN),
    "IT lifts the Nifty 0.9% to 25,921 as TCS, Infosys and HCL Technologies climb 4–5%; Indigo Paints: Buyback at ₹1,400, ₹200 cr",
  );
  assert.equal(teaserSubject({ ...OPEN, data: { ...OPEN.data, afterBell: [] } }), OPEN.data.lead!.headline);
  // A closed-day edition's subject is its own lead story.
  assert.equal(teaserSubject(CLOSED).split("; ")[0], "HAL and Safran sign a pact to make LEAP engine parts in Bengaluru");
  assert.equal(teaserSubject({ ...OPEN, data: {} }), "NextResearch Daily, Tue 8 Dec");
});

test("teaser body: market line, overnight US close, watchlist counts and the edition button", () => {
  const e = teaserEmail(OPEN, 2, 2, US_ROWS, LINKS);
  assert.equal(e.subject, teaserSubject(OPEN));
  // The HTML's figures sit in no-wrap spans; compared with the tags out.
  for (const out of [e.html.replace(/<[^>]+>/g, ""), e.text]) {
    assert.match(out, /Nifty 25,921 \(\+0\.87%\) · FII \+₹684 cr · DII \+₹3,345 cr/);
    // Only closes completed after the edition was built: Monday's S&P 500, not Friday's Nasdaq.
    assert.match(out, /Overnight: S&amp;P 500 7,350 \(\+0\.73%\) at Monday's US close|Overnight: S&P 500 7,350 \(\+0\.73%\) at Monday's US close/);
    assert.doesNotMatch(out, /Nasdaq 24,187/);
  }
  assert.match(e.html, /Your watchlist: <b[^>]*>2 alerts<\/b>, 2 headlines/);
  assert.match(e.text, /Your watchlist: 2 alerts, 2 headlines/);
  assert.match(e.html, /href="https:\/\/x\.test\/daily\/2026-12-08"[^>]*>Read today's edition<\/a>/);
  assert.match(e.text, /Read today's edition: https:\/\/x\.test\/daily\/2026-12-08/);
  assert.match(e.html, /NextResearch Daily/);
  assert.match(e.html, /Tue 8 Dec 2026/);
  // The footer stays the brief's: unsubscribe and "Not investment advice", no F&O expiries.
  assert.match(e.html, /href="https:\/\/x\.test\/brief\/unsubscribe\?t=abc"[^>]*>Unsubscribe<\/a> · Not investment advice/);
  assert.match(e.text, /Unsubscribe: https:\/\/x\.test\/brief\/unsubscribe\?t=abc · Not investment advice/);
  assert.doesNotMatch(e.html, /undefined|NaN|expiry|…/i);
  assert.doesNotMatch(e.text, /[\s(]-\d/); // figures carry the true minus
});

test("teaser: no overnight line when no US session closed after the edition was built", () => {
  const e = teaserEmail(OPEN, 0, 1, [us("sp500", "S&P 500", 7297, -1.5, "2026-12-04")], LINKS);
  assert.doesNotMatch(e.html, /Overnight/);
  assert.doesNotMatch(e.text, /Overnight/);
  assert.match(e.text, /Your watchlist: no alerts, 1 headline$/m);
  assert.equal(overnightRows([us("sp500", "S&P 500", 7297, -1.5, "2026-12-07"), { ...us("nasdaq", "Nasdaq", 0, 0, "2026-12-07"), value: null }], OPEN).length, 1);
});

test("closed-day teaser: the market line is the last close, linked to that close's edition", () => {
  const e = teaserEmail(CLOSED, 1, 0, [], LINKS);
  assert.match(e.html, /<a href="https:\/\/x\.test\/daily\/2026-12-05"[^>]*>Friday's close<\/a>: <span style="white-space:nowrap;">Nifty 25,699<\/span>/);
  assert.match(e.text, /Friday's close: Nifty 25,699 \(https:\/\/x\.test\/daily\/2026-12-05\)/);
  assert.match(e.html, /href="https:\/\/x\.test\/daily\/2026-12-07"[^>]*>Read today's edition/);
  assert.doesNotMatch(e.html, /FII|Overnight/);
});

test("closed-day teaser: the last close is plain text when its edition was never published", () => {
  const e = teaserEmail({ ...CLOSED, data: { ...CLOSED.data, closed: { ...CLOSED.data.closed!, lastEdition: null } } }, 1, 0, [], LINKS);
  assert.match(e.html, /Friday's close: <span style="white-space:nowrap;">Nifty 25,699<\/span>/);
  assert.doesNotMatch(e.html, /daily\/2026-12-05/);
  assert.match(e.text, /^Friday's close: Nifty 25,699$/m);
  assert.doesNotMatch(e.text, /daily\/2026-12-05/);
});

test("teaser watchlist line: omitted when the section could not be read, the brief's wording for an empty watchlist", () => {
  const none = teaserEmail(OPEN, null, null, [], LINKS);
  assert.doesNotMatch(none.html, /Your watchlist/);
  assert.doesNotMatch(none.text, /Your watchlist/);
  const empty = teaserEmail(OPEN, null, null, [], LINKS, { emptyWatchlist: true });
  assert.match(empty.html, /Add stocks to your watchlist to get updates on them here every morning\./);
  assert.match(empty.text, /Add stocks to your watchlist to get updates on them here every morning: https:\/\/x\.test/);
  assert.deepEqual(watchCounts(null), { alerts: null, headlines: null, empty: false });
  assert.deepEqual(watchCounts({ empty: true, line: "x" }), { alerts: null, headlines: null, empty: true });
  const part = { empty: false as const, alerts: [{ text: "a" }, { text: "b" }], stocks: [], news: [], industries: [], baskets: [], ahead: [] };
  assert.deepEqual(watchCounts(part), { alerts: 2, headlines: 0, empty: false });
});

test("teaser escapes the edition's text and thanks a first-time reader", () => {
  const odd = { ...OPEN, data: { ...OPEN.data, lead: { headline: "M&M <rises>", dek: "d" }, afterBell: [] } };
  const e = teaserEmail(odd, 0, 0, [], LINKS, { first: true });
  assert.equal(e.subject, "M&M <rises>");
  assert.match(e.html, /<title>M&amp;M &lt;rises&gt;<\/title>/);
  assert.match(e.html, /Thank you for using NextResearch/);
  assert.match(e.preview, /^Thank you for using NextResearch\. /);
});

test("the teaser goes out only with the Daily on and today's edition published; otherwise the brief as before", () => {
  assert.equal(teaserEdition(undefined, OPEN, "2026-12-08"), OPEN);
  assert.equal(teaserEdition("1", OPEN, "2026-12-08"), OPEN);
  assert.equal(teaserEdition("0", OPEN, "2026-12-08"), null);
  assert.equal(teaserEdition(undefined, OPEN, "2026-12-09"), null); // yesterday's edition is the latest: no teaser
  assert.equal(teaserEdition(undefined, null, "2026-12-08"), null);
});

test("stored teasers round-trip through JSON and are told apart from old briefs", () => {
  const stored = JSON.parse(JSON.stringify(teaserData(OPEN, US_ROWS)));
  assert.ok(isTeaserBrief(stored));
  assert.ok(!isTeaserBrief(MARKET));
  assert.ok(!isTeaserBrief({ kind: "teaser" }));
  const back = storedEdition(stored);
  assert.equal(back.publishAt.getTime(), OPEN.publishAt.getTime());
  assert.equal(teaserEmail(back, 2, 2, stored.us, LINKS).html, teaserEmail(OPEN, 2, 2, US_ROWS, LINKS).html);
});

test("a teaser is sent only on its own morning; an old brief keeps its four-day window", () => {
  const t = teaserData(OPEN, []);
  assert.equal(isSendable("2026-12-08", t, "2026-12-08"), true);
  assert.equal(isSendable("2026-12-08", t, "2026-12-09"), false);
  assert.equal(isSendable("2026-11-05", MARKET, "2026-11-07"), true);
});

test("an old-style brief reuses the row of an email that already covered its close, else takes today's", () => {
  // Rows keyed on the close day (stored before the teaser) and on the send day (after).
  const oldFri = { day: "2026-12-04", data: { ...MARKET, day: "2026-12-04" } };
  const teaserTue = { day: "2026-12-08", data: teaserData(OPEN, []) }; // covers Monday 7 Dec
  const teaserMon = { day: "2026-12-07", data: teaserData(CLOSED, []) }; // Sunday edition, last close Friday 4 Dec
  // First morning after release: Monday's close was never sent, so today's row.
  assert.equal(briefKey([oldFri], "2026-12-07", "2026-12-08"), "2026-12-08");
  // A close already covered (by a teaser or an old brief) maps to that email's row, which is then "already sent".
  assert.equal(briefKey([teaserTue], "2026-12-07", "2026-12-09"), "2026-12-08");
  assert.equal(briefKey([teaserMon], "2026-12-04", "2026-12-08"), "2026-12-07");
  assert.equal(briefKey([oldFri], "2026-12-04", "2026-12-07"), "2026-12-04");
  assert.deepEqual(coveredCloses(teaserData(CLOSED, [])), ["2026-12-04"]);
  assert.deepEqual(coveredCloses(teaserData(OPEN, [])), ["2026-12-07"]);
  assert.deepEqual(coveredCloses(MARKET), ["2026-11-05"]);
  assert.deepEqual(coveredCloses(null), []);
});

// A section with the right container type but bad fields inside: each case costs its own line, never the email.
const BAD = /\b(undefined|NaN)\b|Invalid Date/;
const allOf = (m: { subject: string; preview: string; html: string; text: string }) => [m.subject, m.preview, m.html, m.text].join("\n");
const withData = (e: EditionRow, data: Record<string, unknown>): EditionRow => ({ ...e, data: { ...e.data, ...data } as EditionData });

test("malformed edition fields drop their line, not the email", () => {
  // Lead without headline or dek: the subject falls back, the preview uses its own line.
  const noLead = withData(OPEN, { lead: {} });
  const a = teaserEmail(noLead, null, null, US_ROWS, LINKS, { first: true });
  assert.doesNotMatch(allOf(a), BAD);
  assert.equal(a.subject, "NextResearch Daily, Tue 8 Dec; Indigo Paints: Buyback at ₹1,400, ₹200 cr");
  assert.equal(teaserProblem(noLead, US_ROWS), null);
  // Closed day without lastClose: no market line.
  const noClose = withData(CLOSED, { closed: { nifty: 25698.9 } });
  const b = teaserEmail(noClose, 1, 1, [], LINKS);
  assert.doesNotMatch(allOf(b), BAD);
  assert.doesNotMatch(b.text, /close:/);
  assert.equal(teaserProblem(noClose, []), null);
  // Top after-the-bell item without a subject: the subject is the lead alone.
  const noSubject = withData(OPEN, { afterBell: [{ companyName: "Indigo Paints" }] });
  const c = teaserEmail(noSubject, 2, 2, US_ROWS, LINKS);
  assert.doesNotMatch(allOf(c), BAD);
  assert.equal(c.subject, OPEN.data.lead!.headline);
  assert.equal(teaserProblem(noSubject, US_ROWS), null);
  // FII without its day figure: the market line keeps the Nifty and DII.
  const noFii = withData(OPEN, { market: { ...OPEN.data.market, fii: { month: 2568 } } });
  const d = teaserEmail(noFii, 2, 2, US_ROWS, LINKS);
  assert.doesNotMatch(allOf(d), BAD);
  assert.match(d.text, /^Nifty 25,921 \(\+0\.87%\) · DII \+₹3,345 cr$/m);
  assert.equal(teaserProblem(noFii, US_ROWS), null);
  // Odd overnight rows (null, no value, a bad day) are left out.
  const odd = [null, { ...US_ROWS[0], value: Number.NaN }, { ...US_ROWS[0], day: "Monday" }] as unknown as GlobalRow[];
  assert.doesNotMatch(allOf(teaserEmail(OPEN, 0, 0, odd, LINKS)), /Overnight/);
});

test("a teaser that still can't render is rejected before it is stored, so the brief is built instead", () => {
  // A field the line builders can't route around (the edition's own date) is caught by the trial render.
  assert.equal(teaserProblem({ ...OPEN, editionDate: "not-a-date" }, US_ROWS), 'renders "undefined"');
  // A headline that isn't text is routed around: the default subject, and the teaser passes.
  const odd = withData(OPEN, { lead: { headline: { toString: null } } });
  assert.equal(teaserProblem(odd, []), null);
  assert.match(teaserSubject(odd), /^NextResearch Daily, Tue 8 Dec; /);
  assert.equal(teaserProblem(OPEN, US_ROWS), null);
  assert.equal(teaserProblem(CLOSED, []), null);
});
