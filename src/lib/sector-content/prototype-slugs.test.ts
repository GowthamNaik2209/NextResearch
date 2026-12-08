import assert from "node:assert/strict";
import { test } from "node:test";
import { getSector, listSectorSlugs } from "@/lib/sector-content";
import { buildDeck, getReport } from "@/lib/sector-content/reports";
import { getResearchForSector } from "@/lib/sector-content/docs";
import { listScenarioSections, listScenarios } from "@/lib/sector-content/scenarios";
import { sectorBenchmarks } from "@/lib/sector-content/benchmarks";
import { isFollowable } from "@/lib/follows";

// Object.prototype's own names must read as unknown slugs, never as a hit on the lookup object.
const PROTO = ["constructor", "__proto__", "toString", "hasOwnProperty", "valueOf", "__defineGetter__"];

test("prototype names are not industries", () => {
  for (const slug of PROTO) {
    assert.equal(getSector(slug), null, slug);
    assert.equal(getReport(slug), null, slug);
    assert.equal(buildDeck(slug), null, slug);
    assert.equal(isFollowable(slug), false, slug);
    assert.deepEqual(getResearchForSector(slug), [], slug);
    assert.deepEqual(listScenarios(slug), [], slug);
    assert.deepEqual(listScenarioSections(slug), [], slug);
    assert.deepEqual(sectorBenchmarks(slug), [], slug);
  }
});

test("real slugs still resolve", () => {
  const slugs = listSectorSlugs();
  assert.ok(slugs.length > 0);
  for (const slug of slugs) assert.equal(getSector(slug)?.slug, slug);
});
