import { test } from "node:test";
import assert from "node:assert/strict";
import { MARKET_DASH, marketDash } from "./market-dash";
import { MARKET_BENCHMARKS } from "@/lib/sector-content/benchmarks";

test("every market line has its own dash; the Nifty 50 and Sensex keep their old ones", () => {
  const dashes = MARKET_BENCHMARKS.map((id) => marketDash(id));
  assert.equal(new Set(dashes).size, MARKET_BENCHMARKS.length);
  assert.ok(!dashes.includes("solid"), "solid belongs to industry-index lines");
  assert.equal(MARKET_DASH.nifty50, "dash");
  assert.equal(MARKET_DASH.sensex, "dot");
});
