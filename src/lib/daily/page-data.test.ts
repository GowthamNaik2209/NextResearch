import { test } from "node:test";
import assert from "node:assert/strict";
import { editionOrError, editionView, isCanonicalDate, personalOn, type EditionView } from "./page-data";
import { KEEP_DAYS, publishAtFor } from "./dates";
import type { EditionRow, PersonalPart } from "./types";

test("only real calendar dates written as YYYY-MM-DD are edition dates", () => {
  for (const ok of ["2026-12-08", "2028-02-29", "2026-01-01"]) assert.equal(isCanonicalDate(ok), true, ok);
  for (const bad of ["2026-02-31", "2027-02-29", "2026-13-01", "2026-12-8", "2026-12-08x", "20261208", "", "2026-12-08T00:00"]) assert.equal(isCanonicalDate(bad), false, bad);
});

const VIEW: EditionView = { editionDate: "2026-12-09", covers: "2026-12-08", marketDay: true, data: {}, prev: null };
/** Reads that fail the test if called: the gate must answer without the database. */
const noDb = {
  storedPublishAt: async () => assert.fail("the database must not be read"),
  frozen: async () => assert.fail("the database must not be read"),
};
/** One stored row for 9 Dec with the given publishAt. */
const stored = (publishAt: Date | null) => ({
  storedPublishAt: async (d: string) => (d === "2026-12-09" ? publishAt : null),
  frozen: async () => VIEW,
});

test("a bad date, or one more than a day before its publish time, is no edition, without reading the database", async () => {
  const now = new Date("2026-12-08T10:00:00Z"); // 3:30 pm IST on 8 Dec
  assert.equal(await editionView("2026-02-31", now, noDb), null);
  assert.equal(await editionView("2026-12-10", now, noDb), null, "10 Dec goes out at 12:00 am IST on 10 Dec");
  assert.equal(await editionView("2027-01-01", now, noDb), null);
});

test("the pages gate on the row's stored publishAt, as latestPublished does", async () => {
  // The staging hook stored publishAt = 3:35 pm IST on 8 Dec for the 9 Dec edition.
  const hook = stored(new Date("2026-12-08T10:05:00Z"));
  assert.equal(await editionView("2026-12-09", new Date("2026-12-08T10:00:00Z"), hook), null, "before the stored publishAt");
  assert.deepEqual(await editionView("2026-12-09", new Date("2026-12-08T10:05:00Z"), hook), VIEW, "from the stored publishAt, before midnight");
  // The cron's row: publishAt is midnight IST.
  const cron = stored(publishAtFor("2026-12-09"));
  assert.equal(await editionView("2026-12-09", new Date("2026-12-08T18:29:59Z"), cron), null, "one second before 12:00 am IST");
  assert.deepEqual(await editionView("2026-12-09", new Date("2026-12-08T18:30:00Z"), cron), VIEW);
  // No row: no edition.
  assert.equal(await editionView("2026-12-09", new Date("2026-12-09T10:00:00Z"), stored(null)), null);
});

test("/daily/[date]: a failed read (tables not migrated, database down) is \"error\", not a crash and not a missing edition", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  const down = { storedPublishAt: async () => { throw new Error('relation "DailyEdition" does not exist'); }, frozen: async () => VIEW };
  const now = new Date("2026-12-09T10:00:00Z");
  await assert.rejects(editionView("2026-12-09", now, down), "editionView itself reports the failure (the /daily page shows its could-not-load state)");
  assert.equal(await editionOrError("2026-12-09", now, down), "error");
  assert.equal(logged.mock.callCount(), 1);
  // A genuinely missing or unpublished edition stays null (the real 404).
  assert.equal(await editionOrError("2026-12-09", now, { storedPublishAt: async () => null, frozen: async () => VIEW }), null);
});

const ROW: EditionRow = { covers: "2026-12-08", editionDate: "2026-12-09", publishAt: publishAtFor("2026-12-09"), marketDay: true, spotlight: null, data: {}, notes: [] };
const PART: PersonalPart = { empty: true, line: "x" };
const OLD: EditionRow = { ...ROW, covers: "2026-12-01", editionDate: "2026-12-02", publishAt: publishAtFor("2026-12-02") };
const personalReads = (o: Partial<Parameters<typeof personalOn>[3]> = {}) => ({
  latestEditionDate: async () => "2026-12-09",
  latestPublished: async () => ROW,
  editionByDate: async (d: string): Promise<EditionRow | null> => (d === OLD.editionDate ? OLD : null),
  personalFor: async () => PART,
  ...o,
});

test("personalOn: the reader's section on the latest edition, the sign-up card signed out", async () => {
  const now = new Date("2026-12-09T10:00:00Z");
  assert.equal(await personalOn("2026-12-09", "u1", now, personalReads()), PART);
  assert.equal(await personalOn("2026-12-09", null, now, personalReads()), "signed-out");
  // An older date with no published row keeps today's pointer.
  assert.equal(await personalOn("2026-12-08", "u1", now, personalReads()), "archive");
});

test("personalOn: an older edition inside the kept days builds the reader's section as of that edition; past them it is the pointer", async () => {
  const calls: unknown[][] = [];
  const reads = personalReads({ personalFor: async (...a: unknown[]) => (calls.push(a), PART) });
  // 2 Dec's edition covers 1 Dec: 8 days back on 9 Dec.
  assert.equal(await personalOn("2026-12-02", "u1", new Date("2026-12-09T10:00:00Z"), reads), PART);
  assert.deepEqual(calls, [["u1", OLD, { past: true }]], "built from that edition's own row, marked as past");
  // The covered day starts 12:00 am IST on 1 Dec; it leaves the kept days 14 days later to the minute.
  const edge = Date.parse("2026-12-01T00:00:00+05:30") + KEEP_DAYS * 86_400_000;
  assert.equal(await personalOn("2026-12-02", "u1", new Date(edge), reads), PART);
  assert.equal(await personalOn("2026-12-02", "u1", new Date(edge + 60_000), reads), "expired");
  assert.equal(calls.length, 2, "nothing is read for an edition past the kept days");
  // Signed out on an older edition: today's pointer, and no reader's data read.
  const none = personalReads({ editionByDate: async () => assert.fail("not read signed out"), personalFor: async () => assert.fail("not read signed out") });
  assert.equal(await personalOn("2026-12-02", null, new Date("2026-12-09T10:00:00Z"), none), "archive");
});

test("personalOn fails soft: a database error is the could-not-load state (signed in) or today's pointer, never a crash", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  const boom = async () => {
    throw new Error("connection refused");
  };
  const now = new Date("2026-12-09T10:00:00Z");
  assert.equal(await personalOn("2026-12-09", "u1", now, personalReads({ latestEditionDate: boom })), null);
  assert.equal(await personalOn("2026-12-09", null, now, personalReads({ latestEditionDate: boom })), "archive");
  assert.equal(await personalOn("2026-12-09", "u1", now, personalReads({ latestPublished: boom })), null);
  assert.equal(await personalOn("2026-12-09", "u1", now, personalReads({ personalFor: boom })), null);
  assert.equal(await personalOn("2026-12-02", "u1", now, personalReads({ editionByDate: boom })), null);
  assert.equal(await personalOn("2026-12-02", "u1", now, personalReads({ personalFor: boom })), null);
  assert.equal(logged.mock.callCount(), 6);
});
