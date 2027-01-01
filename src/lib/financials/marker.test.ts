import "dotenv/config";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { loadDue, readTableMarker, shownMark } from "./marker";

const at = 1_000_000;
const installed = { installed: true, marker: "a", installedMarker: "a", checkedAt: at, recheckMs: 60_000 };

test("a server holding the current figures doesn't load them again within the minute", () => {
  assert.equal(loadDue({ ...installed, now: at + 59_000 }), false);
  assert.equal(loadDue({ ...installed, now: at + 60_000 }), true);
});

test("figures published a second ago are loaded at once, not when the minute is up", () => {
  assert.equal(loadDue({ ...installed, marker: "b", now: at + 1_000 }), true);
});

test("a marker that couldn't be read leaves the minute's rule; a server with no figures always loads", () => {
  assert.equal(loadDue({ ...installed, marker: null, now: at + 1_000 }), false);
  assert.equal(loadDue({ ...installed, installed: false, now: at + 1_000 }), true);
});

test("figures kept with another marker than the site's never count as the current ones", () => {
  assert.equal(shownMark("a", "a"), "a");
  assert.notEqual(shownMark("b", "a"), "b");
  assert.notEqual(shownMark("b", "a"), "a");
});

// Read-only, on the real database: the statement runs, and the same figures give the same marker.
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
after(() => prisma.$disconnect());
test("the stored figures' marker is one short, repeatable text", async () => {
  const a = await readTableMarker(prisma);
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.equal(await readTableMarker(prisma), a);
});
