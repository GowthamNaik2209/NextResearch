import { test } from "node:test";
import assert from "node:assert/strict";
import { listSectors } from "@/lib/sector-content";
import { BOTTLENECK_MARKS, bottleneckGroups, bottleneckMarks, listBottlenecks } from "./bottlenecks";

const zones = [
  { id: "a", label: "A", color: "#111", bottlenecks: ["Shared limit", "Only A"] },
  { id: "b", label: "B", color: "#222", bottlenecks: ["Only B", " Shared limit "] },
  { id: "c", label: "C", color: "#333" },
  { id: "d", label: "D", color: "#444", bottlenecks: ["", "Only D"] },
];

test("each sentence is listed once, in model order, with every step that records it", () => {
  const list = listBottlenecks(zones);
  assert.deepEqual(
    list.map((b) => [b.text, b.zoneIds]),
    [
      ["Shared limit", ["a", "b"]],
      ["Only A", ["a"]],
      ["Only B", ["b"]],
      ["Only D", ["d"]],
    ],
  );
  assert.equal(new Set(list.map((b) => b.id)).size, list.length, "ids are unique");
});

test("a picked bottleneck marks only the steps that record it; every other step is 'none'", () => {
  const [shared, onlyA] = listBottlenecks(zones);
  assert.deepEqual(bottleneckMarks(zones, shared), { a: "here", b: "here", c: "none", d: "none" });
  assert.deepEqual(bottleneckMarks(zones, onlyA), { a: "here", b: "none", c: "none", d: "none" });
  const g = bottleneckGroups(zones, shared);
  assert.deepEqual(g.here.map((z) => z.id), ["a", "b"]);
  assert.deepEqual(g.none.map((z) => z.id), ["c", "d"]);
});

test("the key names exactly the marks the view can show", () => {
  assert.deepEqual(BOTTLENECK_MARKS.map((m) => m.mark), ["here", "none"]);
  for (const m of BOTTLENECK_MARKS) assert.doesNotMatch(m.label + m.key, /[\u2013\u2014]/);
});

test("every live sector: each step lands in exactly one group, and at least one step is marked", () => {
  for (const sector of listSectors()) {
    const list = listBottlenecks(sector.zones);
    assert.equal(new Set(list.map((b) => b.id)).size, list.length, sector.slug);
    for (const b of list) {
      const g = bottleneckGroups(sector.zones, b);
      assert.ok(g.here.length >= 1, `${sector.slug}: ${b.text}`);
      assert.equal(g.here.length + g.none.length, sector.zones.length, sector.slug);
    }
  }
});
