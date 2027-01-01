import assert from "node:assert/strict";
import { test } from "node:test";
import { routesFor } from "./KeyboardShortcuts";
import { PHONE_TABS, phoneMenuFor, sectionsFor } from "./NavPill";

const labels = (s: { label: string }[]) => s.map((x) => x.label);

test("the top row: Pro tables and the Strategy tester sit with the main tools, and only the last ones can move under More", () => {
  assert.deepEqual(labels(sectionsFor(true)), ["Analysis", "Baskets", "Pro tables", "Strategy tester", "Connections", "Updates", "Daily"]);
  assert.deepEqual(labels(sectionsFor(true).filter((s) => s.late)), ["Connections", "Updates", "Daily"]);
  assert.deepEqual(labels(sectionsFor(false).filter((s) => s.late)), ["Connections", "Updates"]);
});

test("the phone menu lists the sections without a bottom tab; only the Strategy tester is marked to hide on phones", () => {
  assert.deepEqual(labels(phoneMenuFor(true)), ["Pro tables", "Strategy tester", "Connections", "Updates"]);
  assert.deepEqual(labels(phoneMenuFor(true).filter((s) => s.phone === false)), ["Strategy tester"]);
  assert.equal(PHONE_TABS.length, 5);
});

test("every section has its own shortcut, and the shortcut opens that section", () => {
  const all = sectionsFor(true);
  assert.equal(new Set(all.map((s) => s.shortcut)).size, all.length);
  for (const s of all) assert.equal(routesFor(true)[`Key${s.shortcut}`], s.href, s.label);
});
