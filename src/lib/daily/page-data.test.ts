import { test } from "node:test";
import assert from "node:assert/strict";
import { editionView, isCanonicalDate } from "./page-data";

test("only real calendar dates written as YYYY-MM-DD are edition dates", () => {
  for (const ok of ["2026-12-08", "2028-02-29", "2026-01-01"]) assert.equal(isCanonicalDate(ok), true, ok);
  for (const bad of ["2026-02-31", "2027-02-29", "2026-13-01", "2026-12-8", "2026-12-08x", "20261208", "", "2026-12-08T00:00"]) assert.equal(isCanonicalDate(bad), false, bad);
});

test("a bad date or one not yet published is no edition, without reading the database", async () => {
  const now = new Date("2026-12-08T10:00:00Z"); // 3:30 pm IST on 8 Dec
  assert.equal(await editionView("2026-02-31", now), null);
  assert.equal(await editionView("2026-12-09", now), null, "9 Dec goes out at 12:00 am IST on 9 Dec");
  assert.equal(await editionView("2026-12-09", new Date("2026-12-08T18:29:59Z")), null, "one second before 12:00 am IST");
});
