import { test } from "node:test";
import assert from "node:assert/strict";
import { isOutlook, outlookQueries, pickOutlook } from "./outlook";

const h = (headline: string, source: string, ts = 0, url = `https://x/${encodeURIComponent(headline)}`) => ({ headline, source, url, ts });

test("isOutlook: market-wide pieces about what comes next, from real outlets", () => {
  for (const [t, s] of [
    ["Dalal Street Week Ahead: US FOMC meet, crude oil prices among 10 key factors to watch", "Moneycontrol.com"],
    ["Dalal Street outlook: Fed's rate decision, FII flows and crude oil prices to shape stock market this week", "The Times of India"],
    ["Nifty Outlook for December 7: What should investors watch as Nifty holds above 25,550?", "CNBC TV18"],
    ["Trade Setup for December 7: Top 15 things to know before the opening bell", "Moneycontrol.com"],
    ["Week ahead: US Fed meeting, inflation data, crude oil prices and FIIs activity among key market triggers to watch", "Upstox"],
    ["Stock Market Cues This Week: Fed Policy Decision, US Inflation Data, Crude Oil Prices Among Key Factors To Watch", "Outlook Money"],
    ["Sensex, Nifty outlook: Why the US Fed decision could set the tone for Dalal Street", "Mathrubhumi English"],
  ]) assert.ok(isOutlook({ headline: t, source: s }), t);
});

test("isOutlook: tips, single stocks, predictions, foreign markets, reports and copies are left out", () => {
  for (const [t, s] of [
    ["SBIN Outlook for the Week", "Equitypandit"],
    ["Sensex Prediction for Tomorrow: 84,000 Put Wall in Focus", "Univest"],
    ["Share Market News: Nifty 50 Outlook & Prediction", "Liquide Blog"],
    ["Nifty turns indecisive, 25,500 key support; BDL among top picks: Angel One", "Business Standard"],
    ["Two Trades for Today: A major PSU bank for a 5.05% gain, a large-cap sugar stock for an almost 7% rise", "The Economic Times"],
    ["Wall St Week Ahead Fed interest rate outlook set to test US stocks' fragile rebound", "Reuters"],
    ["Next week's Fed meeting, inflation data could be the year's last major catalysts. Here's what's ahead", "CNBC"],
    ["Closing Bell: Sensex Nears 84,500, Nifty 50 Crosses 25,900; IT Stocks Shine", "Dalal Street Investment Journal"],
    ["Trade Setup For Dec 7: Nifty Finds Hurdle At 25,800; Can Bulls Negate Bearish Signals?", "شبكة تواصل الإخبارية"],
    ["Dalal Street Week Ahead: US FOMC meet, crude oil prices among 10 key factors to watch- Moneycontrol.com", "LinkedIn"],
    ["Matangi Rubber IPO Review: Should You Apply or Avoid? Dalal Street this week", "Dalal Street Investment Journal"],
  ]) assert.ok(!isOutlook({ headline: t, source: s }), t);
});

test("pickOutlook: inside the window, one per outlet before a second, the same headline once, newest first, capped", () => {
  const items = [
    h("Dalal Street week ahead: Fed meet among key factors", "Moneycontrol.com", 50),
    h("Trade Setup for Monday: things to know before the opening bell", "Moneycontrol.com", 60),
    h("Nifty outlook: what to expect this week", "Moneycontrol.com", 70),
    h("Dalal Street outlook: Fed decision to shape markets this week", "The Times of India", 40),
    h("Dalal Street outlook: Fed decision to shape markets this week", "The Times of India", 41, "https://other/url"),
    h("Nifty outlook for Monday as GIFT Nifty holds", "CNBC TV18", 5), // before the window
    h("Sensex outlook: key triggers this week", "Upstox", 200), // after the window
  ];
  const got = pickOutlook(items, 10, 100);
  assert.deepEqual(got.map((x) => [x.source, x.ts]), [["Moneycontrol.com", 70], ["Moneycontrol.com", 60], ["The Times of India", 41]]);
  assert.deepEqual(pickOutlook(items, 10, 100, 2).map((x) => [x.source, x.ts]), [["Moneycontrol.com", 70], ["The Times of India", 41]]);
  assert.deepEqual(pickOutlook([], 0, 1), []);
  // Established outlets first when the cap bites; "Moneycontrol.com" and "moneycontrol.com" are one outlet.
  const mixed = [
    h("Stock market next week: will Sensex rise further?", "theopenpress.in", 90),
    h("Nifty outlook for Monday as GIFT Nifty holds", "CNBC TV18", 20),
    h("Dalal Street week ahead: Fed meet among key factors", "moneycontrol.com", 30),
    h("Trade Setup for Monday: things to know before the opening bell", "Moneycontrol.com", 35),
  ];
  assert.deepEqual(pickOutlook(mixed, 0, 100, 2).map((x) => x.source), ["Moneycontrol.com", "CNBC TV18"]);
  assert.deepEqual(pickOutlook(mixed, 0, 100, 3).map((x) => x.source), ["Moneycontrol.com", "moneycontrol.com", "CNBC TV18"]);
  assert.deepEqual(pickOutlook(mixed, 0, 100).map((x) => x.source), ["theopenpress.in", "Moneycontrol.com", "moneycontrol.com", "CNBC TV18"]);
});

test("outlookQueries: the search covers the days since the last close, 2 to 7", () => {
  assert.match(outlookQueries(1)[0], /when:2d$/);
  assert.match(outlookQueries(3.2)[1], /when:4d$/);
  assert.match(outlookQueries(30)[2], /when:7d$/);
});
