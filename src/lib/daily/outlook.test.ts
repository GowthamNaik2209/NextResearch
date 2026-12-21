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
    ["Stock Market Cues This Week: Fed Policy Decision, US Inflation Data, Crude Oil Prices Among Key Factors To Watch", "Outlook Money"],
    ["Sensex, Nifty outlook: Why the US Fed decision could set the tone for Dalal Street", "Mathrubhumi English"],
  ]) assert.ok(isOutlook({ headline: t, source: s }), t);
});

test("isOutlook: tips, single stocks, predictions, foreign markets, reports and copies are left out", () => {
  for (const [t, s] of [
    ["SBIN Outlook for the Week", "Equitypandit"],
    // A broker's own market view without the Nifty or Sensex named: brokers are not counted as news outlets.
    ["Week ahead: US Fed meeting, inflation data, crude oil prices and FIIs activity among key market triggers to watch", "Upstox"],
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
    // Buy/sell calls and named picks, however they are phrased.
    ["Market outlook: Nifty may hit 26,500; buy HDFC Bank, sell Infosys, says analyst", "Mint"],
    ["Market outlook: Bagadia recommends 3 shares to buy for Monday", "Mint"],
    ["Bank Nifty outlook: buy 52000 CE for target of 300", "Zee Business"],
    ["Buy these 3 stocks before Monday's open; Nifty outlook", "Mint"],
    ["Week ahead: Nifty outlook and 5 stocks to keep an eye on", "Mint"],
    ["Nifty outlook: buy on dips, says Rupak De", "The Economic Times"],
    // Recaps of the week just ended.
    ["Nifty, Sensex snap three-week losing streak this week", "Business Standard"],
    ["Sensex, Nifty end this week 1% higher; IT stocks lead gains", "Mint"],
    ["Taking Stock: Nifty ends week higher; what drove markets this week", "Moneycontrol.com"],
    // Foreign markets and single stocks.
    ["Stock market week ahead: Fed, jobs data, Apple earnings in focus", "The Economic Times"],
    ["Wall Street week ahead: stock market braces for Fed", "Mint"],
    ["Asian markets outlook: Nikkei, Hang Seng eye Fed", "Business Standard"],
    ["Reliance, HDFC Bank stocks outlook: what to expect this week", "The Economic Times"],
    // Another language.
    ["GIFT Nifty संकेत: सोमवार को बाजार कैसा रहेगा", "Zee Business Hindi"],
  ]) assert.ok(!isOutlook({ headline: t, source: s }), t);
  assert.ok(isOutlook({ headline: "Trading Plan: Will Nifty 50 extend gains on Monday?", source: "Moneycontrol.com" }), "Moneycontrol's Trading Plan");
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
  // A rebuild of a past edition searches further back.
  assert.match(outlookQueries(11.4, 14)[0], /when:12d$/);
});
