import { test } from "node:test";
import assert from "node:assert/strict";
import { pastLastSlot, pricesOk, runState } from "./run-status";

const NOW = Date.parse("2026-12-07T14:30:00Z"); // 20:00 IST

test("runState: finished, running under a live lease, unfinished, missing", () => {
  assert.equal(runState(null, NOW), "missing");
  assert.equal(runState({ finishedAt: new Date(NOW - 60_000), leaseUntil: null }, NOW), "finished");
  assert.equal(runState({ finishedAt: null, leaseUntil: new Date(NOW + 60_000) }, NOW), "running");
  assert.equal(runState({ finishedAt: null, leaseUntil: new Date(NOW - 1) }, NOW), "unfinished");
  assert.equal(runState({ finishedAt: null, leaseUntil: null }, NOW), "unfinished");
});

test("pricesOk: finished with the Nifty 50's bar, or the top-up switched off", () => {
  assert.equal(pricesOk({ state: "finished", indexCurrent: true }), true);
  assert.equal(pricesOk({ state: "finished", indexCurrent: false }), false);
  assert.equal(pricesOk({ state: "running", indexCurrent: true }), false);
  assert.equal(pricesOk({ state: "missing", indexCurrent: true }), false);
  assert.equal(pricesOk({ state: "disabled", indexCurrent: false }), true);
});

test("pastLastSlot: from 19:50 IST on the day (14:20 UTC), and every later day", () => {
  assert.equal(pastLastSlot("2026-12-07", Date.parse("2026-12-07T14:05:00Z")), false);
  assert.equal(pastLastSlot("2026-12-07", Date.parse("2026-12-07T14:19:59Z")), false);
  assert.equal(pastLastSlot("2026-12-07", Date.parse("2026-12-07T14:20:00Z")), true);
  assert.equal(pastLastSlot("2026-12-04", Date.parse("2026-12-07T02:00:00Z")), true);
});
