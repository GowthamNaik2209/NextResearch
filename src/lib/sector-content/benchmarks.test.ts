import { test } from "node:test";
import assert from "node:assert/strict";
import { BENCHMARKS, INDEX_SERIES, MARKET_BENCHMARKS, indexSeriesFor, sectorBenchmarks } from "./benchmarks";

test("each broad index page is measured against its own index; every other page against the Nifty 50", () => {
  assert.equal(indexSeriesFor("niftymidcap150").symbol, "NIFTYMIDCAP150.NS");
  assert.equal(indexSeriesFor("nifty500").symbol, "^CRSLDX");
  assert.equal(indexSeriesFor("niftysmallcap250").symbol, "NIFTYSMLCAP250.NS");
  assert.equal(indexSeriesFor("autos"), BENCHMARKS.nifty50);
  assert.deepEqual(Object.keys(INDEX_SERIES).sort(), ["nifty50", "nifty500", "niftymidcap150", "niftysmallcap250"]);
});

test("the market lines offered on every chart include the three broad indices", () => {
  for (const id of ["nifty500", "niftymidcap150", "niftysmallcap250"] as const) assert.ok(MARKET_BENCHMARKS.includes(id), id);
  assert.equal(MARKET_BENCHMARKS[0], "nifty50");
});

test("a broad index page lists its own index", () => {
  for (const id of ["nifty500", "niftymidcap150", "niftysmallcap250"]) assert.deepEqual(sectorBenchmarks(id).map((b) => b.id), [id]);
});
