import { test } from "node:test";
import assert from "node:assert/strict";
import { LAST_INDEX_SLOT_IST_MIN, pastLastSlot, pricesOk, runState } from "./run-status";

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

test("pastLastSlot: from 16:35 IST on the day (11:05 UTC), and every later day", () => {
  assert.equal(pastLastSlot("2026-12-07", Date.parse("2026-12-07T10:55:00Z")), false);
  assert.equal(pastLastSlot("2026-12-07", Date.parse("2026-12-07T11:04:59Z")), false);
  assert.equal(pastLastSlot("2026-12-07", Date.parse("2026-12-07T11:05:00Z")), true);
  assert.equal(pastLastSlot("2026-12-07", Date.parse("2026-12-07T14:00:00Z")), true); // the 19:30 backup
  assert.equal(pastLastSlot("2026-12-04", Date.parse("2026-12-07T02:00:00Z")), true);
});

test("pastLastSlot for the index job: from 16:05 IST (10:35 UTC)", () => {
  assert.equal(pastLastSlot("2026-12-07", Date.parse("2026-12-07T10:34:59Z"), LAST_INDEX_SLOT_IST_MIN), false);
  assert.equal(pastLastSlot("2026-12-07", Date.parse("2026-12-07T10:35:00Z"), LAST_INDEX_SLOT_IST_MIN), true);
});
