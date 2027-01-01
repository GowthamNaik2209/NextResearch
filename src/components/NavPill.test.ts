import assert from "node:assert/strict";
import { test } from "node:test";
import { routesFor } from "./KeyboardShortcuts";
import { PHONE_TABS, phoneMenuFor, sectionsFor } from "./NavPill";

const labels = (s: { label: string }[]) => s.map((x) => x.label);

test("the top row: Industry pools, Pro tables and the Strategy tester come before Baskets, and only the last ones can move under More", () => {
  assert.deepEqual(labels(sectionsFor(true)), ["Analysis", "Industry pools", "Pro tables", "Strategy tester", "Baskets", "Connections", "Updates", "Daily"]);
  assert.deepEqual(labels(sectionsFor(true).filter((s) => s.late)), ["Connections", "Updates", "Daily"]);
  assert.deepEqual(labels(sectionsFor(false).filter((s) => s.late)), ["Connections", "Updates"]);
});

test("the phone menu lists the sections without a bottom tab; only the Strategy tester is marked to hide on phones", () => {
  assert.deepEqual(labels(phoneMenuFor(true)), ["Industry pools", "Pro tables", "Strategy tester", "Connections", "Updates"]);
  assert.deepEqual(labels(phoneMenuFor(true).filter((s) => s.phone === false)), ["Strategy tester"]);
  assert.equal(PHONE_TABS.length, 5);
});

test("every section has its own shortcut, and the shortcut opens that section", () => {
  const all = sectionsFor(true);
  assert.equal(new Set(all.map((s) => s.shortcut)).size, all.length);
  for (const s of all) assert.equal(routesFor(true)[`Key${s.shortcut}`], s.href, s.label);
});
