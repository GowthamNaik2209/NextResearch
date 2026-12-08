import { test } from "node:test";
import assert from "node:assert/strict";
import { byMonth, pickEdition, validDay } from "./archive";

test("validDay: only real YYYY-MM-DD days", () => {
  assert.equal(validDay("2026-12-08"), "2026-12-08");
  assert.equal(validDay(["2026-12-09", "x"]), "2026-12-09");
  assert.equal(validDay("2026-02-30"), null);
  assert.equal(validDay("2026-12-8"), null);
  assert.equal(validDay("8 Dec"), null);
  assert.equal(validDay(""), null);
  assert.equal(validDay(undefined), null);
});

test("byMonth: newest month first, order inside kept", () => {
  const g = byMonth([{ editionDate: "2027-01-02" }, { editionDate: "2027-01-01" }, { editionDate: "2026-12-31" }, { editionDate: "2026-12-08" }]);
  assert.deepEqual(g.map((x) => x.month), ["2027-01", "2026-12"]);
  assert.deepEqual(g[1].items.map((x) => x.editionDate), ["2026-12-31", "2026-12-08"]);
  assert.deepEqual(byMonth([]), []);
});

test("pickEdition: exact date, else the nearest on each side", () => {
  const d = ["2026-12-12", "2026-12-10", "2026-12-08"];
  assert.deepEqual(pickEdition(d, "2026-12-10"), { exact: "2026-12-10", before: null, after: null });
  assert.deepEqual(pickEdition(d, "2026-12-09"), { exact: null, before: "2026-12-08", after: "2026-12-10" });
  assert.deepEqual(pickEdition(d, "2026-12-01"), { exact: null, before: null, after: "2026-12-08" });
  assert.deepEqual(pickEdition(d, "2026-12-20"), { exact: null, before: "2026-12-12", after: null });
  assert.deepEqual(pickEdition([], "2026-12-20"), { exact: null, before: null, after: null });
});
