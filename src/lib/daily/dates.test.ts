import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCovers, coversFor, editionDateFor, isPublished, istDay, publishAtFor } from "./dates";

test("publishAt is 00:00 IST on the edition date", () => {
  assert.equal(publishAtFor("2026-12-08").toISOString(), "2026-12-07T18:30:00.000Z");
});
test("the edition dated D+1 covers D", () => {
  assert.equal(coversFor("2026-12-08"), "2026-12-07");
  assert.equal(editionDateFor("2026-12-31"), "2027-01-01");
  assert.equal(coversFor("2027-03-01"), "2027-02-28");
});
test("the gate flips at exactly midnight IST", () => {
  const p = publishAtFor("2026-12-08");
  assert.equal(isPublished(p, new Date("2026-12-07T18:29:59.999Z")), false);
  assert.equal(isPublished(p, new Date("2026-12-07T18:30:00.000Z")), true);
});
test("a build at 11:15 pm IST covers that IST day", () => {
  assert.equal(buildCovers(new Date("2026-12-07T17:45:00Z")), "2026-12-07");
  assert.equal(istDay(Date.parse("2026-12-07T18:31:00Z")), "2026-12-08");
});
