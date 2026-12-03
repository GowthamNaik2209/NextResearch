import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { primarySector } from "./index";
import { listScenarios } from "./scenarios";

const fixture = (name: string) => JSON.parse(readFileSync(resolve(__dirname, "__fixtures__", name), "utf8"));

test("Nifty 50 scenarios are unchanged", () => {
  assert.deepStrictEqual(JSON.parse(JSON.stringify(listScenarios("nifty50"))), fixture("nifty50-scenarios.json"));
});

test("company homes covered before the broad indices are unchanged", () => {
  const homes = fixture("homes.json") as Record<string, string>;
  assert.ok(Object.keys(homes).length > 100);
  for (const [t, slug] of Object.entries(homes)) assert.equal(primarySector(t), slug, t);
});
