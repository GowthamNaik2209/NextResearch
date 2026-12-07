import assert from "node:assert/strict";
import { test } from "node:test";
import { parseStrategy, parseWeights } from "./strategy";
import { backtestCacheControl } from "./backtest-cache";

test("parseWeights drops a ticker with malformed percent-encoding instead of throwing", () => {
  assert.doesNotThrow(() => parseWeights("%E0:50"));
  assert.equal(parseWeights("%E0:50"), undefined);
  assert.deepEqual(parseWeights("%E0:50,TCS:40,INFY:60"), { TCS: 40, INFY: 60 });
  assert.deepEqual(parseWeights("M%26M:100"), { "M&M": 100 });
});

test("parseStrategy with a malformed cw reads as custom with no weights", () => {
  const s = parseStrategy(new URLSearchParams("w=custom&cw=%25E0:100"));
  assert.equal(s.weighting, "custom");
  assert.equal(s.weights, undefined);
});

test("parseWeights keeps __proto__ as a plain key, never the prototype", () => {
  const w = parseWeights("__proto__:50,TCS:50")!;
  assert.equal(Object.getPrototypeOf(w), Object.prototype);
  assert.ok(Object.hasOwn(w, "__proto__"));
  assert.equal(w.TCS, 50);
});

test("backtest cache: shared only for open baskets, never for a saved one", () => {
  assert.equal(backtestCacheControl("saved-private", false), "private, no-store");
  assert.equal(backtestCacheControl("saved-private", true), "private, no-store");
  for (const pending of [false, true]) {
    for (const kind of ["saved-private", "saved-public"] as const) {
      const h = backtestCacheControl(kind, pending);
      assert.match(h, /^private\b/, `${kind} ${pending}`);
      assert.doesNotMatch(h, /s-maxage|public/, `${kind} ${pending}`);
    }
  }
  assert.equal(backtestCacheControl("open", false), "public, s-maxage=300, stale-while-revalidate=900");
  assert.equal(backtestCacheControl("open", true), "public, s-maxage=30");
});
