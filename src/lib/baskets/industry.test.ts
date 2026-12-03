// The broad market indices (Nifty 500, Midcap 150, Smallcap 250) must not change what a basket
// compares with or how the pools read a company: membership of an index of 500 says nothing about
// what a company does. The expected answers are the ones the site gave before those indices existed.
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { basketStock, countedIndustries, dominantIndustry, isBroadIndex } from "./industry";
import { industryPools } from "./pools-data";

before(installFinancialsFromDatabase);

test("the broad indices are left out of industry counts; the Nifty 50 still counts", () => {
  for (const slug of ["nifty500", "niftymidcap150", "niftysmallcap250"]) assert.ok(isBroadIndex(slug), slug);
  for (const slug of ["nifty50", "railways", "pharma", "pliacc"]) assert.ok(!isBroadIndex(slug), slug);
});

test("dominantIndustry: fixed ticker sets give their pre-index answers", () => {
  const sets: [string, string[]][] = [
    ["pharma", ["SUNPHARMA", "DIVISLAB", "TORNTPHARM", "LAURUSLABS", "APOLLOHOSP", "ZYDUSLIFE", "CIPLA", "DRREDDY"]],
    ["railways", ["LT", "ABB", "BHEL", "SIEMENS", "CGPOWER", "IRFC", "BHARATFORG", "SCHAEFFLER"]],
    ["banks", ["HDFCBANK", "ICICIBANK", "SBIN", "TCS", "BAJFINANCE", "KOTAKBANK", "INFY", "AXISBANK"]],
    ["semiconductors", ["CGPOWER", "DIXON", "SRF", "LINDEINDIA", "NAVINFLUOR", "FLUOROCHEM", "LTTS", "BLUESTARCO"]],
  ];
  for (const [want, tickers] of sets) assert.equal(dominantIndustry(tickers), want, tickers.join(","));
});

test("dominantIndustry: a basket of index-only companies still compares with its index", () => {
  // AIA Engineering and Welspun Corp are mapped only in the broad indices.
  const got = dominantIndustry(["AIAENG", "WELCORP"]);
  assert.ok(got && isBroadIndex(got), String(got));
});

test("counted industries: index membership adds nothing (pre-index counts)", () => {
  const want: Record<string, number> = { ETERNAL: 4, TMPV: 4, KOTAKBANK: 4, "M&M": 4, SBIN: 4, SAIL: 3, ELGIEQUIP: 1, TTML: 1, LT: 14, DIXON: 5 };
  for (const [t, n] of Object.entries(want)) {
    const st = basketStock(t);
    assert.ok(st, t);
    assert.equal(countedIndustries(st).length, n, `${t}: ${countedIndustries(st).map((i) => i.slug).join(",")}`);
  }
});

test("pools: index membership doesn't turn a company into a conglomerate or a sideline", () => {
  const low = (slug: string, t: string) => industryPools(slug)?.companies.find((c) => c.ticker === t)?.lowExposure ?? null;
  // Single-industry names stay "small player"; none of these gets a conglomerate label.
  assert.equal(low("railways", "ELGIEQUIP"), "Small player in the industry");
  assert.equal(low("telecom5g", "TTML"), "Small player in the industry");
  for (const [slug, t] of [["consumerinternet", "ETERNAL"], ["autos", "TMPV"], ["capmarkets", "KOTAKBANK"], ["ev4w", "M&M"], ["realestate", "SBIN"], ["naval", "SAIL"]]) {
    assert.doesNotMatch(low(slug, t) ?? "", /Conglomerate/, `${t} in ${slug}`);
  }
  assert.match(low("railways", "LT") ?? "", /^Conglomerate across 14 industries$/);
});
