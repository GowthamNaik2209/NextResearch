import { test } from "node:test";
import assert from "node:assert/strict";
import { pickThemes } from "./market";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const BASKETS = [
  { slug: "defence", name: "Defence", category: "sector" },
  { slug: "rail", name: "Railways", category: "sector" },
  { slug: "pli", name: "PLI", category: "policy" },
  { slug: "my-basket", name: "Mine", category: "custom" },
];

test("best themes: only 1D figures that run to the brief's day, risers only, best first", () => {
  const rows = [
    { slug: "defence", ret: 2.1, asOf: d("2026-12-07") },
    { slug: "rail", ret: 5.0, asOf: d("2026-12-04") }, // last close's figure: the evening rebuild missed it
    { slug: "pli", ret: 0.8, asOf: d("2026-12-07") },
    { slug: "my-basket", ret: 9, asOf: d("2026-12-07") }, // not an industry or policy basket
  ];
  assert.deepEqual(
    pickThemes(rows, BASKETS, "2026-12-07").map((t) => [t.slug, t.kind, t.ret]),
    [
      ["defence", "Industry", 2.1],
      ["pli", "Policy", 0.8],
    ],
  );
  assert.deepEqual(pickThemes(rows, BASKETS, "2026-12-08"), []);
  assert.deepEqual(pickThemes([{ slug: "defence", ret: -1, asOf: d("2026-12-07") }], BASKETS, "2026-12-07"), []);
});
