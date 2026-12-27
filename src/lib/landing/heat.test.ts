import { test } from "node:test";
import assert from "node:assert/strict";
import { heatCap, heatStep } from "./heat";

test("the deepest step starts at the move one tile in five beat, never under the period's floor", () => {
  // Ten tiles: two beat 30%, so the third largest move sets the cap.
  const year = [66, 42, 30, 28, 14, 8, 2, -3, -9, -16];
  assert.equal(heatCap(year, "1Y"), 30);
  // A quiet day: every move is under the 1D floor of 2%.
  assert.equal(heatCap([0.4, -0.3, 0.1, 1.1, -0.9], "1D"), 2);
  // Big multi-year moves round to tens.
  assert.equal(heatCap([207, 189, 139, 135, 128, 118, 118, 117, 109, 96], "3Y"), 140);
  // Missing figures are left out; none at all falls back to the floor.
  assert.equal(heatCap([null, undefined, Number.NaN], "1M"), 6);
  assert.equal(heatCap([null, 12, -12, 12, -12, 12], "1M"), 12);
});

test("a move takes one of four steps up or down, and a tiny one stays neutral", () => {
  const cap = 20;
  assert.deepEqual(heatStep(null, cap), { tone: "none" });
  assert.deepEqual(heatStep(0.5, cap), { tone: "flat" });
  assert.deepEqual(heatStep(-0.7, cap), { tone: "flat" });
  assert.deepEqual(heatStep(1, cap), { tone: "pos", step: 1 });
  assert.deepEqual(heatStep(6, cap), { tone: "pos", step: 2 });
  assert.deepEqual(heatStep(12, cap), { tone: "pos", step: 3 });
  assert.deepEqual(heatStep(20, cap), { tone: "pos", step: 4 });
  assert.deepEqual(heatStep(250, cap), { tone: "pos", step: 4 });
  assert.deepEqual(heatStep(-5.9, cap), { tone: "neg", step: 1 });
  assert.deepEqual(heatStep(-11.9, cap), { tone: "neg", step: 2 });
  assert.deepEqual(heatStep(-19.9, cap), { tone: "neg", step: 3 });
  assert.deepEqual(heatStep(-20, cap), { tone: "neg", step: 4 });
});
