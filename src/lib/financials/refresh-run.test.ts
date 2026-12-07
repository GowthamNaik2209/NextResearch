import { test } from "node:test";
import assert from "node:assert/strict";
import { afterRetry, failedTickers, maxFailures, RETRY_MARK, retryLimit, retryState, screenerAnswer } from "./refresh";

test("screenerAnswer: 500/502/504 are an outage (back off), like 503; 404 is missing; others retry", () => {
  for (const s of [500, 502, 504]) assert.equal(screenerAnswer(s), "unavailable", String(s));
  for (const s of [429, 403, 503]) assert.equal(screenerAnswer(s), "blocked", String(s));
  assert.equal(screenerAnswer(404), "missing");
  assert.equal(screenerAnswer(200), "ok");
  for (const s of [400, 501, 410]) assert.equal(screenerAnswer(s), "retry", String(s));
});

test("retry pass: the mark splits still-to-retry from failed-twice, and never shows in the tickers", () => {
  assert.deepEqual(retryState(["A", "B"]), { started: false, pending: ["A", "B"], retried: [] });
  let failed = ["A", "B", "C", RETRY_MARK];
  assert.deepEqual(retryState(failed), { started: true, pending: ["A", "B", "C"], retried: [] });
  failed = afterRetry(failed, "A", true); // read on the retry: leaves the list
  failed = afterRetry(failed, "B", false); // failed again: behind the mark
  assert.deepEqual(failed, ["C", RETRY_MARK, "B"]);
  assert.deepEqual(retryState(failed), { started: true, pending: ["C"], retried: ["B"] });
  failed = afterRetry(failed, "C", false);
  assert.deepEqual(retryState(failed).pending, []);
  assert.deepEqual(failedTickers(failed), ["B", "C"]);
});

test("retry pass: skipped when misses are far past the publish limit (Screener broken for everyone)", () => {
  assert.equal(maxFailures(916), 46);
  assert.equal(retryLimit(916), 138);
  assert.equal(retryLimit(40), 15);
});
