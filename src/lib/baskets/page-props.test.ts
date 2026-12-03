import { before, test } from "node:test";
import assert from "node:assert/strict";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { MARKET_BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { compareProps } from "./page-props";

before(installFinancialsFromDatabase);

test("compareProps: a broad index's own line is listed once (as its index, not again as a market line)", () => {
  for (const slug of ["nifty500", "niftymidcap150", "niftysmallcap250"]) {
    const p = compareProps(slug);
    const ids = [...p.indices, ...p.market].map((b) => b.id);
    assert.equal(new Set(ids).size, ids.length, `${slug}: ${ids.join(",")}`);
    assert.deepEqual(p.indices.map((b) => b.id), [slug]);
    assert.ok(p.market.some((b) => b.id === "nifty50"), slug);
  }
});

test("compareProps: other pages keep every market line", () => {
  for (const slug of ["nifty50", "railways", null]) assert.deepEqual(compareProps(slug).market.map((b) => b.id), MARKET_BENCHMARKS, String(slug));
});
