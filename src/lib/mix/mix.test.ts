import { test } from "node:test";
import assert from "node:assert/strict";
import { formatMix, isPersonal, mixHref, mixName, overLimit, parseMix, picksOf, whereOf } from "./mix";

test("a mix survives its link: same picks, same order", () => {
  const picks = ["industry:railways", "stock:M&M", "stock:BAJAJ-AUTO", "basket:cm4x_Yz-1", "watchlist"];
  assert.deepEqual(parseMix(formatMix(picks)), picks);
  const url = new URL(mixHref(picks), "https://x.test");
  assert.equal(url.pathname, "/pro-tables/compare");
  assert.deepEqual(parseMix(url.searchParams.get("mix")), picks, "the & in M&M doesn't cut the link short");
  assert.equal(mixHref([]), "/pro-tables/compare");
});

test("junk in a link is dropped, repeats count once, tickers read in any case", () => {
  assert.deepEqual(parseMix("industry:railways, stock:tatapower ,stock:TATAPOWER,industry:Rail Ways,stock:<b>,basket:,foo:bar,,watchlist,watchlist"), ["industry:railways", "stock:TATAPOWER", "watchlist"]);
  for (const empty of [null, undefined, "", " , "]) assert.deepEqual(parseMix(empty), []);
  assert.equal(parseMix(Array.from({ length: 400 }, (_, i) => `stock:T${i}`).join(",")).length, 150);
});

test("one industry alone has no cap; anything added to it does", () => {
  assert.equal(overLimit(["industry:nifty500"], 500, "pro"), false);
  assert.equal(overLimit(["industry:nifty500", "stock:BEL"], 500, "pro"), true);
  assert.equal(overLimit(["industry:banks", "stock:BEL"], 100, "pro"), false);
  assert.equal(overLimit(["industry:banks", "stock:BEL"], 100, "test"), true);
  assert.equal(overLimit(["industry:railways", "industry:naval"], 75, "test"), false);
  assert.equal(overLimit(["watchlist"], 76, "test"), true);
});

test("only the reader's own baskets and watchlist are personal", () => {
  assert.equal(isPersonal(["industry:railways", "stock:BEL"]), false);
  assert.equal(isPersonal(["stock:BEL", "watchlist"]), true);
  assert.equal(isPersonal(["basket:abc"]), true);
});

test("the tester opens one pick as itself and several as a mix, and reads both back", () => {
  assert.deepEqual(whereOf(["stock:BEL"]), { scope: "stock", target: "BEL" });
  assert.deepEqual(whereOf(["industry:railways"]), { scope: "basket", target: "industry:railways" });
  assert.deepEqual(whereOf(["basket:abc"]), { scope: "basket", target: "abc" });
  assert.deepEqual(whereOf(["watchlist"]), { scope: "basket", target: "mix:watchlist" });
  assert.equal(whereOf([]), null);
  for (const picks of [["stock:BEL"], ["industry:railways"], ["basket:abc"], ["watchlist"], ["industry:railways", "stock:BEL"]]) assert.deepEqual(picksOf(whereOf(picks)!), picks);
});

test("a mix is named after its picks", () => {
  assert.equal(mixName(["Railways"]), "Railways");
  assert.equal(mixName(["Railways", "Tata Power"]), "Railways + Tata Power");
  assert.equal(mixName(["A", "B", "C", "D", "E"]), "A, B and 3 more");
});
