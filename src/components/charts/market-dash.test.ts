import { test } from "node:test";
import assert from "node:assert/strict";
import { MARKET_DASH, marketDash, marketWidth } from "./market-dash";
import { MARKET_BENCHMARKS } from "@/lib/sector-content/benchmarks";

test("every market line looks different on the canvas; the Nifty 50 and Sensex keep their old ones", () => {
  // What the canvas draws: its dash and width. (palette.ts's STYLE gives each dash its own canvas
  // style, with no stand-ins; it isn't imported here, as the chart library doesn't load under node.)
  const looks = MARKET_BENCHMARKS.map((id) => `${marketDash(id)}/${marketWidth(id)}`);
  assert.equal(new Set(looks).size, MARKET_BENCHMARKS.length, looks.join(" "));
  assert.ok(!MARKET_BENCHMARKS.some((id) => marketDash(id) === "solid"), "solid belongs to industry-index lines");
  assert.equal(MARKET_DASH.nifty50, "dash");
  assert.equal(MARKET_DASH.sensex, "dot");
  assert.equal(marketWidth("nifty50"), 2);
  assert.equal(marketWidth("sensex"), 2);
});
