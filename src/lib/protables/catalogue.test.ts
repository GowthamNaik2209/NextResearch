import { test } from "node:test";
import assert from "node:assert/strict";
import { PRO_GROUPS, PRO_METRICS, PRO_METRIC_BY_ID } from "./catalogue";
import { DEFAULT_PREF } from "./state";

test("metric ids are unique and the lookup holds every one", () => {
  const ids = PRO_METRICS.map((m) => m.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(PRO_METRIC_BY_ID.size, ids.length);
});

test("every default chip exists in the catalogue", () => {
  for (const c of DEFAULT_PREF.chips) assert.ok(PRO_METRIC_BY_ID.has(c.id), c.id);
  assert.ok(PRO_METRIC_BY_ID.has(DEFAULT_PREF.sort.id));
});

test("every group has at least one metric and every metric a known group", () => {
  const groups = new Set(PRO_GROUPS.map((g) => g.id));
  for (const g of PRO_GROUPS) assert.ok(PRO_METRICS.some((m) => m.group === g.id), g.id);
  for (const m of PRO_METRICS) assert.ok(groups.has(m.group), m.id);
});

test("copy uses plain words: no advice words, never 'our companies'", () => {
  const bad = /\b(buy|sell|should|recommend)\b|our companies/i;
  for (const m of PRO_METRICS) assert.ok(!bad.test(`${m.label} ${m.note}`), m.id);
  for (const g of PRO_GROUPS) assert.ok(!bad.test(`${g.name} ${g.question}`), g.id);
});

test("filters follow the brief's tests and null never passes", () => {
  const p = (id: string, v: number | boolean | null) => PRO_METRIC_BY_ID.get(id)!.pass!(v);
  assert.equal(p("aboveSma200", 0.1), true);
  assert.equal(p("aboveSma200", 0), false);
  assert.equal(p("near52High", -5), true);
  assert.equal(p("near52High", -5.1), false);
  assert.equal(p("trending", 25), false);
  assert.equal(p("trending", 25.1), true);
  assert.equal(p("volSpike", 1.5), true);
  assert.equal(p("rsiAbove70", 70), false);
  assert.equal(p("rsiBelow30", 29), true);
  assert.equal(p("macdUp", true), true);
  assert.equal(p("macdUp", false), false);
  for (const m of PRO_METRICS) if (m.pass) assert.equal(m.pass(null), false, m.id);
});

test("lowFirst metrics are exactly the brief's list", () => {
  const low = PRO_METRICS.filter((m) => m.lowFirst).map((m) => m.id).sort();
  assert.deepEqual(low, ["beta", "combinedRatio", "gnpa", "nnpa", "pb", "pe", "peg3", "ps", "sizeRank", "vol"].sort());
});

test("beta and volatility say which figures they are: the projections' (2 years weekly, Blume; the last year)", () => {
  const beta = PRO_METRICS.find((x) => x.id === "beta")!;
  assert.match(beta.label, /2Y weekly/);
  assert.match(beta.note, /Blume/);
  assert.match(PRO_METRICS.find((x) => x.id === "vol")!.label, /1Y/);
  assert.match(PRO_METRICS.find((x) => x.id === "ret1y")!.note, /pop-up/);
});
